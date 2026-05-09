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

// ─── Voice hook ────────────────────────────────────────────────────────────────
type VoiceState = "idle" | "listening" | "unsupported";

const VOICE_ERRORS: Record<string, string> = {
  "not-allowed": "الميكروفون محظور. على iPhone: الإعدادات ← Safari ← الميكروفون ← سماح. على Android: إعدادات الموقع في المتصفح ← الميكروفون ← سماح.",
  "no-speech": "لم يُكتشف أي صوت. تحدث بوضوح وحاول مرة أخرى.",
  "network": "خطأ في الشبكة أثناء التعرف على الصوت. تحقق من الاتصال.",
  "aborted": "",
  "audio-capture": "لم يتم العثور على ميكروفون. تأكد من السماح بالوصول.",
  "service-not-allowed": "خدمة التعرف على الصوت غير مدعومة في هذا المتصفح. جرّب Chrome أو Safari.",
};

function useVoiceInput(onResult: (text: string) => void) {
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [voiceError, setVoiceError] = useState<string>("");
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const supported =
    typeof window !== "undefined" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  const stop = useCallback(() => {
    if (recognitionRef.current) {
      // Detach handlers first so abort doesn't fire onerror
      recognitionRef.current.onerror = null;
      recognitionRef.current.onend = null;
      try { recognitionRef.current.abort(); } catch {}
      recognitionRef.current = null;
    }
    setVoiceState("idle");
  }, []);

  const start = useCallback(() => {
    if (!supported) {
      setVoiceState("unsupported");
      return;
    }

    // If already listening, stop first then return (toggle behaviour)
    if (recognitionRef.current) {
      stop();
      return;
    }

    setVoiceError("");

    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    const rec: SpeechRecognition = new SR();
    rec.lang = "ar-SA";
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setVoiceState("listening");
      setVoiceError("");
    };

    rec.onresult = (e: SpeechRecognitionEvent) => {
      const transcript = e.results[0][0].transcript.trim();
      if (transcript) onResult(transcript);
    };

    rec.onerror = (e: SpeechRecognitionErrorEvent) => {
      const msg = VOICE_ERRORS[e.error] ?? `خطأ: ${e.error}`;
      if (msg) setVoiceError(msg);
      recognitionRef.current = null;
      setVoiceState("idle");
    };

    rec.onend = () => {
      recognitionRef.current = null;
      setVoiceState("idle");
    };

    recognitionRef.current = rec;

    try {
      rec.start();
    } catch {
      recognitionRef.current = null;
      setVoiceError("تعذّر تشغيل الميكروفون. حاول مرة أخرى.");
      setVoiceState("idle");
    }
  }, [supported, onResult, stop]);

  const toggle = useCallback(() => {
    if (voiceState === "listening") {
      stop();
    } else {
      start();
    }
  }, [voiceState, start, stop]);

  // Cleanup on unmount
  useEffect(() => () => { try { recognitionRef.current?.abort(); } catch {} }, []);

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

  return (
    <Card
      className="overflow-hidden border-border/60 bg-card/70 shadow-none"
      data-testid="card-ai-chat"
    >
      {/* Listening indicator banner */}
      <AnimatePresence>
        {isListening && (
          <motion.div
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
              جارٍ الاستماع… تحدث بالعربية
            </div>
          </motion.div>
        )}
        {!isListening && voiceError && (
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

      {/* Input */}
      <form
        className="flex items-center gap-2 border-t border-border/60 bg-background/60 px-3 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          sendText(value);
        }}
        data-testid="form-chat"
      >
        {/* Mic button — only shown when Speech API is supported */}
        {voiceSupported && (
          <Button
            type="button"
            variant="outline"
            className={
              "h-11 w-11 shrink-0 p-0 transition-colors " +
              (isListening
                ? "border-primary bg-primary/10 text-primary hover:bg-primary/20"
                : "")
            }
            onClick={toggleVoice}
            disabled={thinking || !conversationId}
            title={isListening ? "إيقاف التسجيل" : "إدخال صوتي بالعربية"}
            data-testid="button-voice-input"
          >
            {isListening ? (
              <MicOff className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </Button>
        )}

        <Input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={isListening ? "جارٍ الاستماع…" : "اسأل عن خدمة أو استفسر عن أي شيء…"}
          className="h-11"
          disabled={thinking || !conversationId || isListening}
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
