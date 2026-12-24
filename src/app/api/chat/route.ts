import Anthropic from "@anthropic-ai/sdk";
import { MAX_MESSAGE_CHARS, MAX_USER_MESSAGES, USER_MESSAGES_BEFORE_SHARING } from "@/lib/chat-limits";
import { MAX_REPLY_CHARS, MAX_TOTAL_CHARS, parseMessages, totalChars } from "@/lib/chat-messages";
import { getPartner } from "@/lib/partners";
import { retrieveContext } from "@/lib/rag";
import { checkRateLimit } from "@/lib/rate-limit";
import { buildSystemPrompt } from "@/lib/system-prompt";

const client = new Anthropic();

const WHATSAPP = "[WhatsApp](https://wa.me/971502709379)";
const LIMIT_MESSAGES = {
  minute:
    "Çok hızlı mesaj gönderiyorsunuz. Lütfen bir dakika sonra tekrar deneyin.\n\nYou're sending messages very quickly. Please try again in a minute.",
  day: `Bugünlük mesaj sınırına ulaştınız. Özlem Hanım'a ${WHATSAPP} üzerinden yazabilirsiniz.\n\nYou've reached today's message limit. You can message Özlem on ${WHATSAPP}.`,
  site: `Edua bugün çok yoğun. Özlem Hanım'a ${WHATSAPP} üzerinden yazabilirsiniz.\n\nEdua is very busy today. You can message Özlem on ${WHATSAPP}.`,
  chat: `Bu sohbet için mesaj sınırına ulaştınız. Özlem Hanım'a ${WHATSAPP} üzerinden yazabilirsiniz.\n\nYou've reached the message limit for this chat. You can message Özlem on ${WHATSAPP}.`,
  long: `Mesajınız çok uzun. Lütfen ${MAX_MESSAGE_CHARS} karakterden kısa yazın.\n\nYour message is too long. Please keep it under ${MAX_MESSAGE_CHARS} characters.`,
};

function refuse(status: number, message: string) {
  return new Response(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { messages?: unknown; partner?: unknown } | null;
  const messages = parseMessages(body?.messages);
  if (messages?.at(-1)?.role !== "user") return new Response("Invalid request", { status: 400 });

  const partner = getPartner(body?.partner);
  if (body?.partner && !partner) return new Response("Unknown partner", { status: 400 });

  const userMessages = messages.filter((m) => m.role === "user");
  if (userMessages.some((m) => m.content.length > MAX_MESSAGE_CHARS)) {
    return refuse(413, LIMIT_MESSAGES.long);
  }
  if (
    userMessages.length > MAX_USER_MESSAGES ||
    totalChars(messages) > MAX_TOTAL_CHARS ||
    messages.some((m) => m.content.length > MAX_REPLY_CHARS)
  ) {
    return refuse(429, LIMIT_MESSAGES.chat);
  }

  const exceeded = await checkRateLimit(req.headers, "chat", { partner });
  if (exceeded) {
    return refuse(429, LIMIT_MESSAGES[exceeded as "minute" | "day" | "site"]);
  }

  // Get the latest user message for context retrieval
  const query = userMessages.at(-1)?.content ?? "";

  // Retrieve relevant context from the knowledge base
  let systemPrompt = buildSystemPrompt(
    partner && { name: partner.name, canShare: userMessages.length >= USER_MESSAGES_BEFORE_SHARING }
  );
  if (query) {
    try {
      const timeout = new Promise<string>((resolve) => setTimeout(() => resolve(""), 2500));
      const context = await Promise.race([retrieveContext(query), timeout]);
      if (context) {
        systemPrompt += `\n\n---\nInformation from the database related to this question. Use it in your answer, and reply in the user's language:\n\n${context}`;
      }
    } catch {
      // RAG failure is non-fatal — answer without context
    }
  }

  const stream = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2048,
    system: systemPrompt,
    messages,
    stream: true,
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      for await (const event of stream) {
        if (
          event.type === "content_block_delta" &&
          event.delta.type === "text_delta"
        ) {
          controller.enqueue(encoder.encode(event.delta.text));
        }
      }
      controller.close();
    },
  });

  return new Response(readable, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
