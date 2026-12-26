import Anthropic from "@anthropic-ai/sdk";
import { MAX_MESSAGE_CHARS, MAX_USER_MESSAGES, USER_MESSAGES_BEFORE_SHARING } from "@/lib/chat-limits";
import { MAX_REPLY_CHARS, MAX_TOTAL_CHARS, parseMessages, totalChars } from "@/lib/chat-messages";
import { getPartner } from "@/lib/partners";
import { greetingLanguage } from "@/lib/greeting";
import { retrieveContext } from "@/lib/rag";
import { checkRateLimit } from "@/lib/rate-limit";
import { findSchoolsTool, runSchoolSearch } from "@/lib/school-search";
import { buildSystemPrompt } from "@/lib/system-prompt";
import { isTurkishRelevant } from "@/lib/turkish";

const client = new Anthropic();

const MAX_SEARCH_ROUNDS = 3;

const WHATSAPP = "[WhatsApp](https://wa.me/971502709379)";
const LIMIT_MESSAGES = {
  minute:
    "Çok hızlı mesaj gönderiyorsunuz. Lütfen bir dakika sonra tekrar deneyin.\n\nYou're sending messages very quickly. Please try again in a minute.",
  day: `Bugünlük mesaj sınırına ulaştınız. Özlem Hanım'a ${WHATSAPP} üzerinden yazabilirsiniz.\n\nYou've reached today's message limit. You can message Ozlem on ${WHATSAPP}.`,
  site: `Edua bugün çok yoğun. Özlem Hanım'a ${WHATSAPP} üzerinden yazabilirsiniz.\n\nEdua is very busy today. You can message Ozlem on ${WHATSAPP}.`,
  chat: `Bu sohbet için mesaj sınırına ulaştınız. Özlem Hanım'a ${WHATSAPP} üzerinden yazabilirsiniz.\n\nYou've reached the message limit for this chat. You can message Ozlem on ${WHATSAPP}.`,
  closed: `Bu sayfa şu anda kullanılamıyor. Özlem Hanım'a ${WHATSAPP} üzerinden yazabilirsiniz.\n\nThis page is not available at the moment. You can message Ozlem on ${WHATSAPP}.`,
  long: `Mesajınız çok uzun. Lütfen ${MAX_MESSAGE_CHARS} karakterden kısa yazın.\n\nYour message is too long. Please keep it under ${MAX_MESSAGE_CHARS} characters.`,
};

function refuse(status: number, message: string) {
  return new Response(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    messages?: unknown;
    partner?: unknown;
    language?: unknown;
  } | null;
  const messages = parseMessages(body?.messages);
  if (messages?.at(-1)?.role !== "user") return new Response("Invalid request", { status: 400 });

  const partner = await getPartner(body?.partner);
  if (body?.partner && !partner) return refuse(410, LIMIT_MESSAGES.closed);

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
  const language = greetingLanguage(body?.language);
  const turkish = isTurkishRelevant(userMessages.map((m) => m.content), language);
  let systemPrompt = buildSystemPrompt(
    partner && {
      name: partner.name,
      kind: partner.kind,
      readerDemo: partner.readerDemo,
      canShare: userMessages.length >= USER_MESSAGES_BEFORE_SHARING,
    },
    language,
    turkish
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

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        const conversation: Anthropic.MessageParam[] = [...messages];
        let wroteText = false;

        for (let round = 0; round <= MAX_SEARCH_ROUNDS; round++) {
          const stream = client.messages.stream({
            model: "claude-sonnet-4-6",
            max_tokens: 2048,
            system: systemPrompt,
            messages: conversation,
            tools: [findSchoolsTool(turkish)],
            // The last round must answer with what has been found
            tool_choice: { type: round < MAX_SEARCH_ROUNDS ? "auto" : "none" },
          });

          let startsNewPart = wroteText;
          for await (const event of stream) {
            if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
              const separator = startsNewPart ? "\n\n" : "";
              controller.enqueue(encoder.encode(separator + event.delta.text));
              startsNewPart = false;
              wroteText = true;
            }
          }

          const reply = await stream.finalMessage();
          if (reply.stop_reason !== "tool_use") break;

          const results = await Promise.all(
            reply.content
              .filter((block) => block.type === "tool_use")
              .map(async (block) => ({
                type: "tool_result" as const,
                tool_use_id: block.id,
                ...(await runSchoolSearch(block.input, turkish)),
              }))
          );
          conversation.push({ role: "assistant", content: reply.content }, { role: "user", content: results });
        }
        controller.close();
      } catch (e) {
        console.error("Chat reply failed:", e);
        controller.error(e);
      }
    },
  });

  return new Response(readable, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
