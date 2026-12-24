import { after } from "next/server";
import { Resend } from "resend";
import { checkRateLimit } from "@/lib/rate-limit";

function getResend() {
  return new Resend(process.env.RESEND_API_KEY);
}

const MAX_BODY_CHARS = 300_000;

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

type Message = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  try {
    const body = await req.text();
    if (body.length > MAX_BODY_CHARS) return new Response("Too large", { status: 413 });

    const { messages, userName, userEmail } = JSON.parse(body) as {
      messages: Message[];
      answers?: string[];
      userName?: string;
      userEmail?: string;
    };

    if (!messages?.length) return new Response("ok");

    if (await checkRateLimit(req.headers, "transcript")) {
      return new Response("Too many requests", { status: 429 });
    }

    const transcript = messages
      .map((m) =>
        m.role === "user"
          ? `👤 Kullanıcı:\n${m.content}`
          : `🤖 Edua:\n${m.content}`
      )
      .join("\n\n---\n\n");

    const date = new Date().toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });

    const html = `
<h2>Edua by Edualist — Sohbet Özeti</h2>
<p><strong>Tarih:</strong> ${date}</p>
${userName ? `<p><strong>Ad:</strong> ${escapeHtml(userName)}</p>` : ""}
${userEmail ? `<p><strong>E-posta:</strong> <a href="mailto:${escapeHtml(userEmail)}">${escapeHtml(userEmail)}</a></p>` : ""}
<hr/>
<pre style="font-family:sans-serif;white-space:pre-wrap;line-height:1.6">${escapeHtml(transcript)}</pre>
    `.trim();

    // Respond immediately so sendBeacon is never blocked by Resend latency;
    // after() keeps the function alive until the email has been sent.
    after(async () => {
      try {
        const { error } = await getResend().emails.send({
          from: "Edubot <noreply@edubot.com.tr>",
          to: "ceo@edualist.com",
          subject: `Edua — Sohbet Logu — ${date}`,
          html,
        });
        if (error) console.error("Transcript email failed:", error);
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
