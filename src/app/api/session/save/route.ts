import { MAX_MESSAGE_CHARS, MAX_USER_MESSAGES } from "@/lib/chat-limits";
import { MAX_REPLY_CHARS, MAX_TOTAL_CHARS, parseMessages, totalChars } from "@/lib/chat-messages";
import { visitorLocation } from "@/lib/location";
import { getPartner, knownAgentId } from "@/lib/partners";
import { checkRateLimit } from "@/lib/rate-limit";
import { getSupabase } from "@/lib/supabase";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function text(value: unknown, max: number): string | null {
  return typeof value === "string" ? value.trim().slice(0, max) || null : null;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const sessionId = body?.sessionId;
    const messages = parseMessages(body?.messages);
    if (!body || typeof sessionId !== "string" || !UUID.test(sessionId) || !messages?.length) {
      return new Response("Invalid request", { status: 400 });
    }

    if (
      messages.filter((m) => m.role === "user").length > MAX_USER_MESSAGES ||
      messages.some((m) => m.content.length > (m.role === "user" ? MAX_MESSAGE_CHARS : MAX_REPLY_CHARS)) ||
      // The chat limit applies before Edua's latest reply is added
      totalChars(messages) > MAX_TOTAL_CHARS + MAX_REPLY_CHARS
    ) {
      return new Response("Too large", { status: 413 });
    }

    const partner = await getPartner(body.partner);
    if (body.partner && !partner) return new Response("Unknown partner", { status: 400 });

    if (await checkRateLimit(req.headers, "save", { partner })) {
      return new Response("Too many requests", { status: 429 });
    }

    const utm = (body.utm ?? {}) as Record<string, unknown>;
    const { city, country } = visitorLocation(req.headers);
    const { error } = await getSupabase()
      .from("sessions")
      .upsert(
        {
          session_id: sessionId,
          user_name: text(body.userName, 100),
          user_email: text(body.userEmail, 254),
          answers: [],
          message_count: messages.length,
          messages,
          utm_source: text(utm.source, 200),
          utm_medium: text(utm.medium, 200),
          utm_campaign: text(utm.campaign, 200),
          // Left out when unknown, so a later save never clears it
          ...(country && { city, country }),
          // Left out for the main site, so it works even before supabase/partners.sql has been run
          ...(partner && {
            partner: partner.slug,
            partner_agent: knownAgentId(partner, body.agent) ?? null,
          }),
        },
        { onConflict: "session_id" }
      );

    if (error) {
      console.error("Session save failed:", error.code, error.message);
      return new Response("Session save failed", { status: 500 });
    }
    return new Response("ok");
  } catch (e) {
    console.error("Session save failed:", e);
    return new Response("Session save failed", { status: 500 });
  }
}
