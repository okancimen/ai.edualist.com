import { after } from "next/server";
import { Resend } from "resend";

function getResend() {
  return new Resend(process.env.RESEND_API_KEY);
}

type Message = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  try {
    const { messages, userName, userEmail } = (await req.json()) as {
      messages: Message[];
      answers?: string[];
      userName?: string;
      userEmail?: string;
    };

    if (!messages?.length) return new Response("ok");

    const transcript = messages
      .map((m) =>
        m.role === "user"
          ? `👤 Kullanıcı:\n${m.content}`
          : `🤖 Ela:\n${m.content}`
      )
      .join("\n\n---\n\n");

    const date = new Date().toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });

    const html = `
<h2>Ela by Edualist — Sohbet Özeti</h2>
<p><strong>Tarih:</strong> ${date}</p>
${userName ? `<p><strong>Ad:</strong> ${userName}</p>` : ""}
${userEmail ? `<p><strong>E-posta:</strong> <a href="mailto:${userEmail}">${userEmail}</a></p>` : ""}
<hr/>
<pre style="font-family:sans-serif;white-space:pre-wrap;line-height:1.6">${transcript}</pre>
    `.trim();

    // Respond immediately so sendBeacon is never blocked by Resend latency;
    // after() keeps the function alive until the email has been sent.
    after(async () => {
      try {
        const { error } = await getResend().emails.send({
          from: "Edubot <noreply@edubot.com.tr>",
          to: "ceo@edualist.com",
          subject: `Ela — Sohbet Logu — ${date}`,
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
