import { useEffect, useRef, useState } from "react";
import { Bot, Send, Sparkles, Trash2, User } from "lucide-react";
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

  async function send() {
    const text = value.trim();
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

  return (
    <Card
      className="overflow-hidden border-border/60 bg-card/70 shadow-none"
      data-testid="card-ai-chat"
    >
      {/* Header */}
      <div
        className="flex items-center justify-between gap-3 border-b border-border/60 bg-muted/20 px-4 py-3"
        data-testid="row-ai-chat-header"
      >
        <div className="flex items-center gap-2" data-testid="row-ai-chat-title">
          <div
            className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-primary/25 via-primary/10 to-transparent ring-1 ring-primary/20"
            aria-hidden="true"
            data-testid="img-ai-chat-badge"
          >
            <Sparkles className="h-4 w-4 text-primary" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-[650]" data-testid="text-ai-chat-title">
              المساعد الذكي
            </p>
            <p
              className="text-xs text-muted-foreground"
              data-testid="text-ai-chat-subtitle"
            >
              مدعوم بالذكاء الاصطناعي
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={clearChat}
          className="h-8 w-8 text-muted-foreground hover:text-destructive"
          title="مسح المحادثة"
          data-testid="button-chat-clear"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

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
          send();
        }}
        data-testid="form-chat"
      >
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="اسأل عن خدمة أو استفسر عن أي شيء…"
          className="h-11"
          disabled={thinking || !conversationId}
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
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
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
        return <span key={i}>{p}</span>;
      })}
    </p>
  );
}
