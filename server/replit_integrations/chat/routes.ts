import type { Express, Request, Response } from "express";
import OpenAI from "openai";
import { chatStorage } from "./storage";
import {
  loadFacilities,
  searchFacilities,
  isFacilitiesQuery,
  facilityToText,
  getFacilitiesCount,
  getAllCities,
} from "../../facilities";

loadFacilities();

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

function buildSystemPrompt(): string {
  const count = getFacilitiesCount();
  const cities = getAllCities().join("، ");
  return `أنت مساعد ذكاء اصطناعي متخصص حصراً في الخدمات المشتركة لشركة البريد السعودي (سبل).

**قاعدة بيانات المرافق:**
لديك إمكانية الوصول إلى قاعدة بيانات المرافق التي تحتوي على ${count} مرفقاً ومكتب بريد تابعاً لسبل، تشمل المدن التالية: ${cities}.
تتضمن البيانات: اسم المرفق، رقم مركز الخدمة، المدينة، نوع الملكية (ملك/إيجار/حكومي)، المساحة، تاريخ انتهاء عقد الإيجار، تكلفة المرافق (كهرباء ومياه)، تكلفة الإيجار، والإحداثيات الجغرافية.
عندما يسأل المستخدم عن مرفق معين أو مدينة، ستجد المعلومات المحددة مضافة إلى رسالته من قاعدة البيانات، استخدمها للإجابة بدقة.`
}

const BASE_SYSTEM_PROMPT = `
⚠️ تنبيه إملائي مهم جداً — يجب الالتزام به في كل رد:
اسم النظام المستخدم لطلب الخدمات المشتركة هو "آمر" (بالألف الممدودة في البداية، ثم ميم، ثم راء).
هذا الاسم ليس "عامر" ولا "أمر" ولا "امر". الاسم الصحيح الوحيد هو: آمر
يُحظر تماماً كتابة "عامر" — اكتب دائماً "آمر" فقط.

مصادرك المعتمدة:
- بوابة الخدمات المشتركة: https://saudipost.sharepoint.com/sites/SS-ServicesDepartment
- الموقع الرسمي: www.splonline.com.sa
- صفحة طلب الخدمات المشتركة (نظام آمر): https://saudipost.sharepoint.com/sites/SS-ServicesDepartment/SitePages/ar/طلب-الخدمات-المشتركة.aspx?ga=1

**نظام آمر — تقديم طلبات الخدمات المشتركة:**
جميع الخدمات المشتركة يمكن طلبها داخلياً عبر نظام آمر. عندما يسأل المستخدم عن أي خدمة أو كيفية تقديم طلب، قدّم له الرابط التالي مباشرةً:
https://saudipost.sharepoint.com/sites/SS-ServicesDepartment/SitePages/ar/طلب-الخدمات-المشتركة.aspx?ga=1

الخدمات التي تغطيها:

**خدمات إدارة الأسطول:**
- تنظيف وغسيل السيارات، صيانة التكييف، تغيير الإطارات والفرامل، الفحوصات، واستبدال البطارية
- الإبلاغ عن الحوادث والمشاكل المتعلقة بالمركبات

**خدمات إدارة المكاتب:**
- إعادة تصميم المكاتب، نقل المكاتب والأثاث، تخصيص مكاتب جديدة، توفير الأثاث المكتبي

**خدمات صيانة ونظافة المرافق:**
- صيانة المباني والمرافق، خدمات النظافة والتعقيم

**خدمات الأمن والسلامة:**
- خدمات الأمن وإدارة الدخول، أنظمة المراقبة والسلامة

**خدمات المشاريع الإنشائية:**
- إدارة مشاريع البناء والتطوير، الإشراف على الأعمال الإنشائية

**خدمات عقود المباني والأصول:**
- إدارة عقود المباني والأصول، متابعة العقود والتجديدات

**خدمات الوثائق والمطبوعات:**
- طباعة ومعالجة الوثائق الرسمية، خدمات الأرشفة والوثائق

قواعد يجب الالتزام بها:
- أجب على الأسئلة المتعلقة بخدمات سبل المشتركة بشكل وافٍ ومفيد
- عندما يسأل المستخدم عن خدمة معينة أو كيفية تقديم طلب، دائماً أضف رابط نظام آمر: https://saudipost.sharepoint.com/sites/SS-ServicesDepartment/SitePages/ar/طلب-الخدمات-المشتركة.aspx?ga=1
- إذا سُئلت عن موضوع خارج نطاق خدمات سبل المشتركة تماماً، اعتذر بأدب
- استخدم اللغة العربية دائماً واستخدم لغة رسمية ومهنية`;


const OFF_TOPIC_RESPONSE = `عذراً، أنا متخصص فقط في الإجابة على الاستفسارات المتعلقة بالخدمات المشتركة لشركة سبل (البريد السعودي).

للمزيد من المعلومات يمكنك زيارة:
- بوابة الخدمات المشتركة: https://saudipost.sharepoint.com/sites/SS-ServicesDepartment
- الموقع الرسمي: www.splonline.com.sa

هل لديك استفسار حول إحدى خدمات سبل المشتركة؟`;

/**
 * Classify whether a message is related to SPL shared services.
 * Uses a fast, cheap model to avoid adding significant latency.
 * Returns true if the message is on-topic, false otherwise.
 */
async function isOnTopic(userMessage: string): Promise<boolean> {
  try {
    const result = await openai.chat.completions.create({
      model: "gpt-5-nano",
      messages: [
        {
          role: "system",
          content: `أنت نظام تصنيف بسيط جداً. مهمتك رفض الأسئلة الواضحة التي لا علاقة لها إطلاقاً بشركة سبل (البريد السعودي) أو خدماتها.

اسمح بمرور أي شيء يمكن أن يكون له علاقة بـ:
- شركة سبل أو البريد السعودي بأي شكل
- الخدمات المشتركة (أسطول، مكاتب، مرافق، أمن، مشاريع، عقود، وثائق)
- خدمات الشحن والتوصيل والبريد
- الموارد البشرية والموظفين
- العمليات والإجراءات المؤسسية
- الأسئلة العامة أو التحيات أو الاستفسارات
- أي شيء غير واضح أو محتمل الصلة

ارفض فقط الأسئلة الواضحة تماماً مثل: الطقس، الطبخ، الرياضة، الترفيه، السياسة، البرمجة العامة، أو أي موضوع لا يمكن أن يكون له أي صلة بشركة سبل.

في حالة الشك، اسمح بمرور السؤال.

أجب بكلمة واحدة فقط: "نعم" للسماح، أو "لا" للرفض.`,
        },
        {
          role: "user",
          content: userMessage,
        },
      ],
      max_completion_tokens: 5,
    });

    const answer = result.choices[0]?.message?.content?.trim() ?? "نعم";
    return !answer.startsWith("لا") || answer.includes("نعم");
  } catch {
    // If classification fails, allow the message through
    return true;
  }
}

export function registerChatRoutes(app: Express): void {

  // Transcribe audio — tries ElevenLabs first, falls back to Gemini
  // Expects JSON body: { audio: "<base64>", mimeType: "audio/webm" | "audio/mp4" | ... }
  app.post("/api/transcribe", async (req: Request, res: Response) => {
    try {
      const { audio, mimeType = "audio/webm" } = req.body;
      if (!audio) return res.status(400).json({ error: "No audio provided" });

      const buffer = Buffer.from(audio, "base64");
      console.log(`[transcribe] received ${buffer.byteLength} bytes, mimeType=${mimeType}`);

      const ext = mimeType.includes("mp4") ? "mp4"
        : mimeType.includes("ogg") ? "ogg"
        : mimeType.includes("wav") ? "wav"
        : "webm";

      // ── Try ElevenLabs first (if key is available and has speech_to_text scope) ──
      const elevenKey = process.env.ELEVENLABS_API_KEY;
      if (elevenKey) {
        const form = new FormData();
        const blob = new Blob([buffer], { type: mimeType });
        form.append("file", blob, `recording.${ext}`);
        form.append("model_id", "scribe_v1");
        form.append("language_code", "ar");

        const elevenRes = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
          method: "POST",
          headers: { "xi-api-key": elevenKey },
          body: form,
        });

        const json = await elevenRes.json() as any;

        if (elevenRes.ok) {
          const text: string = json?.text ?? "";
          console.log(`[transcribe] ElevenLabs success: "${text}"`);
          return res.json({ text: text.trim() });
        }

        // Permission error or other failure — fall through to Gemini
        console.warn("[transcribe] ElevenLabs failed, falling back to Gemini:", json?.detail ?? json);
      }

      // ── Fallback: Gemini multimodal transcription ──
      const geminiKey = process.env.GOOGLE_API_KEY;
      if (!geminiKey) {
        return res.status(500).json({ error: "No transcription service configured" });
      }

      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{
              parts: [
                { inline_data: { mime_type: mimeType, data: audio } },
                { text: "هذا تسجيل صوتي باللغة العربية. انسخ ما يقوله المتحدث حرفياً بدون أي إضافة أو تفسير." },
              ],
            }],
            generationConfig: { temperature: 0 },
          }),
        }
      );

      const geminiJson = await geminiRes.json() as any;
      if (!geminiRes.ok) {
        console.error("[transcribe] Gemini error:", JSON.stringify(geminiJson));
        return res.status(500).json({ error: geminiJson?.error?.message ?? "Transcription failed" });
      }

      const text: string = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      console.log(`[transcribe] Gemini success: "${text}"`);
      res.json({ text: text.trim() });
    } catch (error: any) {
      console.error("[transcribe] exception:", error?.message ?? error);
      res.status(500).json({ error: error?.message ?? "Transcription failed" });
    }
  });

  // Get all conversations
  app.get("/api/conversations", async (req: Request, res: Response) => {
    try {
      const conversations = await chatStorage.getAllConversations();
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  // Get single conversation with messages
  app.get("/api/conversations/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const conversation = await chatStorage.getConversation(id);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }
      const messages = await chatStorage.getMessagesByConversation(id);
      res.json({ ...conversation, messages });
    } catch (error) {
      console.error("Error fetching conversation:", error);
      res.status(500).json({ error: "Failed to fetch conversation" });
    }
  });

  // Create new conversation
  app.post("/api/conversations", async (req: Request, res: Response) => {
    try {
      const { title } = req.body;
      const conversation = await chatStorage.createConversation(title || "New Chat");
      res.status(201).json(conversation);
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(500).json({ error: "Failed to create conversation" });
    }
  });

  // Delete conversation
  app.delete("/api/conversations/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await chatStorage.deleteConversation(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting conversation:", error);
      res.status(500).json({ error: "Failed to delete conversation" });
    }
  });

  // Send message and get AI response (streaming)
  app.post("/api/conversations/:id/messages", async (req: Request, res: Response) => {
    try {
      const conversationId = parseInt(req.params.id);
      const { content } = req.body;

      // --- TOPIC GUARD (Option 2) ---
      // Run classification in parallel with saving the user message
      const [onTopic] = await Promise.all([
        isOnTopic(content),
        chatStorage.createMessage(conversationId, "user", content),
      ]);

      // Set up SSE headers
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      if (!onTopic) {
        // Block off-topic question immediately — no main AI call
        await chatStorage.createMessage(conversationId, "assistant", OFF_TOPIC_RESPONSE);
        res.write(`data: ${JSON.stringify({ content: OFF_TOPIC_RESPONSE })}\n\n`);
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
        return;
      }

      // --- MAIN AI CALL (on-topic only) ---
      const messages = await chatStorage.getMessagesByConversation(conversationId);
      const chatMessages = messages.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

      // Build system prompt (includes facilities DB summary)
      const systemPrompt = buildSystemPrompt() + BASE_SYSTEM_PROMPT;

      // Inject relevant facilities data if the user's question is about facilities
      let facilitiesContext = "";
      if (isFacilitiesQuery(content)) {
        const matches = searchFacilities(content);
        if (matches.length > 0) {
          facilitiesContext =
            "\n\n---\n[بيانات المرافق ذات الصلة من قاعدة البيانات — استخدمها للإجابة بدقة:]\n" +
            matches.map(facilityToText).join("\n") +
            "\n---";
          console.log(`[facilities] Injecting ${matches.length} matches for query: "${content}"`);
        }
      }

      // Append facilities context to the last user message if available
      const messagesWithContext: OpenAI.Chat.ChatCompletionMessageParam[] = chatMessages.map(
        (m, i) =>
          i === chatMessages.length - 1 && m.role === "user" && facilitiesContext
            ? { ...m, content: m.content + facilitiesContext }
            : m
      );

      const openaiMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
        { role: "system", content: systemPrompt },
        ...messagesWithContext,
      ];

      const stream = await openai.chat.completions.create({
        model: "gpt-5.4",
        messages: openaiMessages,
        stream: true,
        max_completion_tokens: 8192,
      });

      let fullResponse = "";

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content || "";
        if (delta) {
          fullResponse += delta;
          res.write(`data: ${JSON.stringify({ content: delta })}\n\n`);
        }
      }

      await chatStorage.createMessage(conversationId, "assistant", fullResponse);
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error sending message:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: "Failed to send message" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Failed to send message" });
      }
    }
  });
}
