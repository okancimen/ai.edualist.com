import { after } from "next/server";
import { escapeHtml } from "@/lib/escape-html";
import { formatLocation, visitorLocation } from "@/lib/location";
import { getPartner, knownAgentId } from "@/lib/partners";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendTranscript } from "@/lib/transcript-email";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const MAX_BODY_CHARS = 300_000;

type Message = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  try {
    const body = await req.text();
    if (body.length > MAX_BODY_CHARS) return new Response("Too large", { status: 413 });

    const { sessionId, messages, userName, userEmail, partner: partnerSlug, agent } = JSON.parse(body) as {
      sessionId?: unknown;
      messages: Message[];
      answers?: string[];
      userName?: string;
      userEmail?: string;
      partner?: string;
      agent?: string;
    };

    if (!messages?.length) return new Response("ok");

    // A failed lookup only loses the agency's name, not the transcript
    const partner = await getPartner(partnerSlug).catch(() => undefined);
    const agentId = partner && knownAgentId(partner, agent);

    if (await checkRateLimit(req.headers, "transcript", { partner })) {
      return new Response("Too many requests", { status: 429 });
    }

    const transcript = messages
      .map((m) =>
        m.role === "user"
          ? `👤 Visitor:\n${m.content}`
          : `🤖 Edua:\n${m.content}`
      )
      .join("\n\n---\n\n");

    const date = new Date().toLocaleString("en-GB", { timeZone: "Europe/Istanbul" });

    const location = formatLocation(visitorLocation(req.headers));

    const html = `
<h2>Edua by Edualist: Chat transcript</h2>
<p><strong>Date:</strong> ${date}</p>
${userName ? `<p><strong>Name:</strong> ${escapeHtml(userName)}</p>` : ""}
${userEmail ? `<p><strong>Email:</strong> <a href="mailto:${escapeHtml(userEmail)}">${escapeHtml(userEmail)}</a></p>` : ""}
${location ? `<p><strong>Approximate location:</strong> ${escapeHtml(location)}</p>` : ""}
${partner ? `<p><strong>Agency:</strong> ${escapeHtml(partner.name)}${agentId ? ` (${escapeHtml(partner.agents[agentId].name)})` : ""}</p>` : ""}
<hr/>
<pre style="font-family:sans-serif;white-space:pre-wrap;line-height:1.6">${escapeHtml(transcript)}</pre>
    `.trim();

    // Respond immediately so sendBeacon is never blocked by Resend latency;
    // after() keeps the function alive until the email has been sent.
    after(async () => {
      try {
        const id = typeof sessionId === "string" && UUID.test(sessionId) ? sessionId : null;
        await sendTranscript(id, `Edua chat transcript, ${date}`, html);
      } catch (e) {
        console.error("Transcript email failed:", e);
      }
    });

    return new Response(JSON.stringify({ ok: true }));
  } catch (e) {
    console.error("Session end error:", e);
    return new Response(String(e), { status: 500 });
  }
}
