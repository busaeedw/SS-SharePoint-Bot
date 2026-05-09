import type { Express, Request, Response } from "express";
import OpenAI, { toFile } from "openai";
import { chatStorage } from "./storage";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const SYSTEM_PROMPT = `أنت مساعد ذكاء اصطناعي متخصص حصراً في الخدمات المشتركة لشركة البريد السعودي (سبل).

مصادرك المعتمدة:
- بوابة الخدمات المشتركة: https://saudipost.sharepoint.com/sites/SS-ServicesDepartment
- الموقع الرسمي: www.splonline.com.sa
- صفحة طلب الخدمات المشتركة (نظام عامر): https://saudipost.sharepoint.com/sites/SS-ServicesDepartment/SitePages/ar/طلب-الخدمات-المشتركة.aspx?ga=1

**نظام عامر (Amer) — تقديم طلبات الخدمات المشتركة:**
جميع الخدمات المشتركة يمكن طلبها داخلياً عبر نظام عامر. عندما يسأل المستخدم عن أي خدمة أو كيفية تقديم طلب، قدّم له الرابط التالي مباشرةً:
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
- عندما يسأل المستخدم عن خدمة معينة أو كيفية تقديم طلب، دائماً أضف رابط نظام عامر: https://saudipost.sharepoint.com/sites/SS-ServicesDepartment/SitePages/ar/طلب-الخدمات-المشتركة.aspx?ga=1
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

  // Transcribe audio using OpenAI Whisper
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

      const file = await toFile(buffer, `recording.${ext}`, { type: mimeType });

      // Use a direct OpenAI client for Whisper (audio proxy may differ from chat proxy)
      const whisperClient = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const result = await whisperClient.audio.transcriptions.create({
        model: "whisper-1",
        file,
        language: "ar",
      });

      console.log(`[transcribe] success: "${result.text}"`);
      res.json({ text: result.text.trim() });
    } catch (error: any) {
      const detail = error?.message ?? String(error);
      const status = error?.status ?? 500;
      console.error(`[transcribe] error (${status}):`, detail, error?.error ?? "");
      res.status(500).json({ error: detail });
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

      const openaiMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
        { role: "system", content: SYSTEM_PROMPT },
        ...chatMessages,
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
