import { useCallback, useEffect, useRef, useState } from "react";
import { Bot, Mic, MicOff, Send, User } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

type ChatRole = "user" | "assistant";

type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
};

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

// ─── Voice hook (MediaRecorder → Whisper) ──────────────────────────────────────
// Works in any browser that supports MediaRecorder (Chrome, Safari, Firefox,
// DuckDuckGo, Edge…) — no Web Speech API needed.

type VoiceState = "idle" | "listening" | "transcribing";

function useVoiceInput(onResult: (text: string) => void) {
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [voiceError, setVoiceError] = useState<string>("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const supported =
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function";

  const stop = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop(); // triggers onstop → sends to Whisper
    }
  }, []);

  const start = useCallback(async () => {
    if (!supported) {
      setVoiceError("المتصفح لا يدعم تسجيل الصوت.");
      return;
    }
    if (voiceState !== "idle") return;

    setVoiceError("");
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Pick a supported MIME type
      const mimeType = ["audio/webm", "audio/mp4", "audio/ogg"]
        .find((m) => MediaRecorder.isTypeSupported(m)) ?? "";

      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        // Stop all mic tracks
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        setVoiceState("transcribing");

        try {
          const blob = new Blob(chunksRef.current, {
            type: mimeType || "audio/webm",
          });
          // Convert blob to base64 safely (loop avoids stack overflow for large buffers)
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              const dataUrl = reader.result as string;
              // data:[mime];base64,[data]
              resolve(dataUrl.split(",")[1]);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });

          const resp = await fetch("/api/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ audio: base64, mimeType: blob.type }),
          });

          const json = await resp.json();
          if (!resp.ok) {
            console.error("Transcribe error:", json);
            throw new Error(json.error || "Transcription failed");
          }
          if (json.text) onResult(json.text);
          else setVoiceError("لم يُكتشف أي كلام. حاول مرة أخرى.");
        } catch (err) {
          console.error("Voice transcription catch:", err);
          setVoiceError("تعذّر تحويل الصوت إلى نص. حاول مرة أخرى.");
        } finally {
          setVoiceState("idle");
        }
      };

      recorder.start();
      setVoiceState("listening");
    } catch (err: any) {
      if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
        setVoiceError(
          "الميكروفون محظور. في DuckDuckGo: اضغط على الثلاث نقاط (⋮) ← الإعدادات ← الخصوصية ← أذونات الميكروفون، أو جرّب فتح الرابط في متصفح Safari مباشرةً."
        );
      } else {
        setVoiceError("تعذّر الوصول إلى الميكروفون. تحقق من الإعدادات وحاول مرة أخرى.");
      }
      setVoiceState("idle");
    }
  }, [supported, voiceState, onResult]);

  const toggle = useCallback(() => {
    if (voiceState === "listening") {
      stop();
    } else if (voiceState === "idle") {
      start();
    }
  }, [voiceState, start, stop]);

  // Cleanup on unmount
  useEffect(() => () => {
    try { mediaRecorderRef.current?.stop(); } catch {}
    streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  return { voiceState, voiceError, setVoiceError, toggle, supported };
}
// ───────────────────────────────────────────────────────────────────────────────

export default function AIChatBox() {
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: uid(),
      role: "assistant",
      content: "مرحباً — أنا مساعد خدمات سبل. يمكنني مساعدتك في الاستفسار عن أي من الخدمات المشتركة المتاحة. كيف أقدر أساعدك اليوم؟",
    },
  ]);
  const [value, setValue] = useState("");
  const [thinking, setThinking] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Voice: when recognition returns text, send directly (bypass async state)
  const handleVoiceResult = useCallback((text: string) => {
    setValue(text);
    sendText(text);
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  const { voiceState, voiceError, setVoiceError, toggle: toggleVoice, supported: voiceSupported } =
    useVoiceInput(handleVoiceResult);

  function scrollToBottom() {
    requestAnimationFrame(() =>
      bottomRef.current?.scrollIntoView({ behavior: "smooth" })
    );
  }

  // Create a new conversation on first load
  useEffect(() => {
    fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "جلسة المساعد" }),
    })
      .then((r) => r.json())
      .then((conv) => setConversationId(conv.id))
      .catch(console.error);
  }, []);

  async function sendText(text: string) {
    text = text.trim();
    if (!text || thinking || !conversationId) return;

    const userMsg: ChatMessage = { id: uid(), role: "user", content: text };
    setMessages((m) => [...m, userMsg]);
    setValue("");
    setThinking(true);
    scrollToBottom();

    const assistantId = uid();
    setMessages((m) => [
      ...m,
      { id: assistantId, role: "assistant", content: "" },
    ]);

    try {
      const resp = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });

      if (!resp.ok || !resp.body) throw new Error("Request failed");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value: chunk } = await reader.read();
        if (done) break;

        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event = JSON.parse(line.slice(6));
            if (event.content) {
              setMessages((m) =>
                m.map((msg) =>
                  msg.id === assistantId
                    ? { ...msg, content: msg.content + event.content }
                    : msg
                )
              );
              scrollToBottom();
            }
          } catch {
            // ignore parse errors
          }
        }
      }
    } catch {
      setMessages((m) =>
        m.map((msg) =>
          msg.id === assistantId
            ? {
                ...msg,
                content: "عذراً، حدث خطأ أثناء معالجة طلبك. يرجى المحاولة مرة أخرى.",
              }
            : msg
        )
      );
    } finally {
      setThinking(false);
      scrollToBottom();
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }

  async function clearChat() {
    if (conversationId) {
      await fetch(`/api/conversations/${conversationId}`, { method: "DELETE" }).catch(() => {});
    }

    const resp = await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "جلسة المساعد" }),
    });
    const conv = await resp.json();
    setConversationId(conv.id);
    setMessages([
      {
        id: uid(),
        role: "assistant",
        content: "تم مسح المحادثة. كيف أقدر أساعدك الآن؟",
      },
    ]);
    setValue("");
  }

  const isListening = voiceState === "listening";
  const isTranscribing = voiceState === "transcribing";

  return (
    <Card
      className="overflow-hidden border-border/60 bg-card/70 shadow-none"
      data-testid="card-ai-chat"
    >
      {/* Status banners: listening / transcribing / error */}
      <AnimatePresence>
        {isListening && (
          <motion.div
            key="listening-banner"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="flex items-center justify-center gap-2 bg-primary/10 px-4 py-2 text-xs font-medium text-primary">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
              </span>
              جارٍ الاستماع… اضغط زر الميكروفون مجدداً للإرسال
            </div>
          </motion.div>
        )}
        {isTranscribing && (
          <motion.div
            key="transcribing-banner"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="flex items-center justify-center gap-2 bg-primary/10 px-4 py-2 text-xs font-medium text-primary">
              <span className="inline-flex gap-1">
                <span className="animate-bounce opacity-60" style={{ animationDelay: "0ms" }}>●</span>
                <span className="animate-bounce opacity-60" style={{ animationDelay: "150ms" }}>●</span>
                <span className="animate-bounce opacity-60" style={{ animationDelay: "300ms" }}>●</span>
              </span>
              جارٍ تحويل الصوت إلى نص…
            </div>
          </motion.div>
        )}
        {voiceState === "idle" && voiceError && (
          <motion.div
            key="voice-error"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div
              className="flex cursor-pointer items-center justify-center gap-2 bg-destructive/10 px-4 py-2 text-xs font-medium text-destructive"
              onClick={() => setVoiceError("")}
              data-testid="text-voice-error"
            >
              {voiceError} — اضغط للإغلاق
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages */}
      <ScrollArea className="h-[380px]" data-testid="scroll-chat">
        <div className="space-y-3 p-4" data-testid="list-chat-messages">
          <AnimatePresence initial={false}>
            {messages.map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className={
                  "flex items-end gap-2 " +
                  (m.role === "user" ? "flex-row-reverse" : "flex-row")
                }
                data-testid={`row-chat-message-${m.id}`}
              >
                {/* Avatar */}
                <div
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-2xl bg-muted/45 ring-1 ring-border/60"
                  aria-hidden="true"
                  data-testid={`img-chat-avatar-${m.id}`}
                >
                  {m.role === "assistant" ? (
                    <Bot className="h-4 w-4 text-primary" />
                  ) : (
                    <User className="h-4 w-4 text-foreground/80" />
                  )}
                </div>

                {/* Bubble */}
                <div
                  className={
                    "max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ring-1 " +
                    (m.role === "user"
                      ? "bg-primary text-primary-foreground ring-primary/20"
                      : "bg-card ring-border/60")
                  }
                  data-testid={`bubble-chat-${m.id}`}
                >
                  {m.content === "" && m.role === "assistant" ? (
                    <span className="inline-flex gap-1" data-testid="text-chat-typing">
                      <span className="animate-bounce delay-0 opacity-60">●</span>
                      <span className="animate-bounce delay-150 opacity-60">●</span>
                      <span className="animate-bounce delay-300 opacity-60">●</span>
                    </span>
                  ) : (
                    <RichText
                      text={m.content}
                      testId={`text-chat-content-${m.id}`}
                    />
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      {/* Sample questions */}
      {messages.length <= 1 && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-border/60 bg-background/40 px-3 py-2">
          {[
            "ما هي خدمات قطاع الخدمات المشتركة",
            "ما هي خدمات إدارة الأسطول",
            "كيف أطلب صيانة مرفق",
            "ما هي مرافق سبل في الدمام؟",
            "ما هو رابط النظام للدخول على الخدمات",
          ].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setValue(q)}
              className="rounded-full border border-primary/40 bg-primary/5 px-3 py-1 text-xs text-primary transition-colors hover:bg-primary/15 hover:border-primary/70 text-right"
              data-testid={`button-sample-question-${q.slice(0, 10)}`}
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form
        className="flex items-center gap-2 border-t border-border/60 bg-background/60 px-3 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          sendText(value);
        }}
        data-testid="form-chat"
      >
        {/* Mic button — shown whenever MediaRecorder is supported */}
        {voiceSupported && (
          <Button
            type="button"
            variant="outline"
            className={
              "h-11 w-11 shrink-0 p-0 transition-colors " +
              (isListening
                ? "border-red-500 bg-red-50 text-red-600 hover:bg-red-100"
                : isTranscribing
                ? "border-primary bg-primary/10 text-primary"
                : "")
            }
            onClick={toggleVoice}
            disabled={thinking || !conversationId || isTranscribing}
            title={
              isListening
                ? "إيقاف التسجيل وإرساله"
                : isTranscribing
                ? "جارٍ التحويل…"
                : "إدخال صوتي بالعربية"
            }
            data-testid="button-voice-input"
          >
            {isListening ? (
              <MicOff className="h-4 w-4" />
            ) : isTranscribing ? (
              <span className="inline-flex gap-0.5 text-[8px] leading-none">
                <span className="animate-bounce" style={{ animationDelay: "0ms" }}>●</span>
                <span className="animate-bounce" style={{ animationDelay: "120ms" }}>●</span>
                <span className="animate-bounce" style={{ animationDelay: "240ms" }}>●</span>
              </span>
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </Button>
        )}

        <Input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={
            isListening
              ? "جارٍ الاستماع… اضغط الميكروفون للإرسال"
              : isTranscribing
              ? "جارٍ تحويل الصوت إلى نص…"
              : "اسأل عن خدمة أو استفسر عن أي شيء…"
          }
          className="h-11"
          disabled={thinking || !conversationId || isListening || isTranscribing}
          data-testid="input-chat"
        />

        <Button
          type="submit"
          className="h-11 w-11 shrink-0 p-0"
          disabled={!value.trim() || thinking || !conversationId}
          data-testid="button-chat-send"
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </Card>
  );
}

function RichText({ text, testId }: { text: string; testId: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|https?:\/\/[^\s,،()[\]]+)/g).filter(Boolean);
  return (
    <p className="whitespace-pre-wrap" data-testid={testId}>
      {parts.map((p, i) => {
        if (p.startsWith("**") && p.endsWith("**")) {
          return (
            <strong key={i} className="font-[700]">
              {p.slice(2, -2)}
            </strong>
          );
        }
        if (p.startsWith("http://") || p.startsWith("https://")) {
          return (
            <a
              key={i}
              href={p}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 opacity-90 hover:opacity-100 break-all"
            >
              {p}
            </a>
          );
        }
        return <span key={i}>{p}</span>;
      })}
    </p>
  );
}
