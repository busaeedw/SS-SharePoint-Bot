import { useMemo, useRef, useState } from "react";
import { Bot, Send, Sparkles, User } from "lucide-react";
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
  ts: number;
};

const KB: Array<{ q: RegExp; a: string }> = [
  {
    q: /track|tracking|shipment|delivery/i,
    a: "لتتبع شحنة، افتح **اللوجستيات والتسليم** ثم استخدم خيار التتبع. إذا عندك رقم تتبع شاركه هنا وسأوضح لك أهم المؤشرات (الأحداث، الوقت المتوقع، وحالة التسليم).",
  },
  {
    q: /branch|location|nearest|map|hours/i,
    a: "تبحث عن فرع؟ استخدم **الفروع والمواقع** للبحث حسب المدينة/الحي ومعرفة ساعات العمل. قلّي مدينتك ونوع الخدمة (استلام، تسليم، استفسار) وأرشدك للخيار الأنسب.",
  },
  {
    q: /policy|document|template|form/i,
    a: "للسياسات والنماذج، توجه إلى **المستندات والسياسات**. إذا قلت لي الموضوع (موارد بشرية، مشتريات، أمن، عمليات) سأقترح أسرع مسار وكلمات البحث.",
  },
  {
    q: /access|permission|role|login|account/i,
    a: "للصلاحيات والوصول، استخدم **الأمن والصلاحيات**. إذا ذكرت النظام/الدور المطلوب، سأوضح لك خطوات الطلب وما المعلومات التي يفضل تضمينها.",
  },
  {
    q: /support|help|issue|ticket/i,
    a: "للمساعدة، افتح **المساعدة والدعم** واختر المسار الموجه. اكتب مشكلتك وسأقترح التصنيف المناسب وما التفاصيل التي يفضل إرفاقها.",
  },
];

function answerFor(text: string) {
  const hit = KB.find((k) => k.q.test(text));
  if (hit) return hit.a;
  return "أقدر أساعدك توصل للخدمة المناسبة بسرعة. جرّب تسأل عن **التتبع** أو **الفروع** أو **المستندات** أو **الصلاحيات** أو **الدعم** — أو اكتب هدفك بجملة واحدة.";
}

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

export default function AIChatBox() {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: uid(),
      role: "assistant",
      content:
        "مرحباً — أنا مساعد الخدمات المشتركة. كيف أقدر أساعدك اليوم؟",
      ts: Date.now(),
    },
  ]);
  const [value, setValue] = useState("");
  const [thinking, setThinking] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const canSend = useMemo(() => value.trim().length > 0 && !thinking, [value, thinking]);

  function scrollToBottom() {
    requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }));
  }

  async function send() {
    const text = value.trim();
    if (!text || thinking) return;

    const userMsg: ChatMessage = {
      id: uid(),
      role: "user",
      content: text,
      ts: Date.now(),
    };

    setMessages((m) => [...m, userMsg]);
    setValue("");
    setThinking(true);

    scrollToBottom();

    // Simulated assistant response (mockup mode)
    await new Promise((r) => setTimeout(r, 550));

    const assistantMsg: ChatMessage = {
      id: uid(),
      role: "assistant",
      content: answerFor(text),
      ts: Date.now(),
    };

    setMessages((m) => [...m, assistantMsg]);
    setThinking(false);
    scrollToBottom();
  }

  return (
    <Card
      className="overflow-hidden border-border/60 bg-card/70 shadow-none"
      data-testid="card-ai-chat"
    >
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
              المساعد
            </p>
            <p className="text-xs text-muted-foreground" data-testid="text-ai-chat-subtitle">
              نموذج تجريبي (معرفة محلية)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2" data-testid="row-ai-chat-actions">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setMessages([
                {
                  id: uid(),
                  role: "assistant",
                  content:
                    "Conversation cleared. What do you want to do next—track a shipment, find a branch, or locate a document?",
                  ts: Date.now(),
                },
              ]);
              setValue("");
            }}
            data-testid="button-chat-clear"
>
            مسح
          </Button>
        </div>
      </div>

      <ScrollArea className="h-[360px]" data-testid="scroll-chat">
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
                  "flex items-start gap-3 " +
                  (m.role === "user" ? "justify-end" : "justify-start")
                }
                data-testid={`row-chat-message-${m.id}`}
              >
                {m.role === "assistant" ? (
                  <div
                    className="grid h-9 w-9 place-items-center rounded-2xl bg-muted/45 ring-1 ring-border/60"
                    aria-hidden="true"
                    data-testid={`img-chat-avatar-${m.id}`}
                  >
                    <Bot className="h-4 w-4 text-foreground/80" />
                  </div>
                ) : null}

                <div
                  className={
                    "max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ring-1 " +
                    (m.role === "user"
                      ? "bg-foreground text-background ring-foreground/15"
                      : "bg-card ring-border/60")
                  }
                  data-testid={`bubble-chat-${m.id}`}
                >
                  <RichText text={m.content} testId={`text-chat-content-${m.id}`} />
                </div>

                {m.role === "user" ? (
                  <div
                    className="grid h-9 w-9 place-items-center rounded-2xl bg-muted/45 ring-1 ring-border/60"
                    aria-hidden="true"
                    data-testid={`img-chat-avatar-${m.id}`}
                  >
                    <User className="h-4 w-4 text-foreground/80" />
                  </div>
                ) : null}
              </motion.div>
            ))}
          </AnimatePresence>

          {thinking ? (
            <div
              className="flex items-center gap-3"
              data-testid="row-chat-thinking"
            >
              <div
                className="grid h-9 w-9 place-items-center rounded-2xl bg-muted/45 ring-1 ring-border/60"
                aria-hidden="true"
              >
                <Bot className="h-4 w-4 text-foreground/80" />
              </div>
              <div
                className="rounded-2xl bg-card px-4 py-3 text-sm text-muted-foreground ring-1 ring-border/60"
                data-testid="text-chat-thinking"
              >
                Thinking…
              </div>
            </div>
          ) : null}

          <div ref={bottomRef} />
        </div>
      </ScrollArea>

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
          placeholder="اسأل عن خدمة…"
          className="h-11"
          data-testid="input-chat"
        />
        <Button
          type="submit"
          className="h-11 gap-2"
          disabled={!canSend}
          data-testid="button-chat-send"
        >
          <Send className="h-4 w-4" />
          إرسال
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
