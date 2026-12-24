import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { Resend } from "resend";

function getResend() {
  return new Resend(process.env.RESEND_API_KEY);
}

const HOUR = 60 * 60 * 1000;

function formatDubai(d: Date, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("tr-TR", { timeZone: "Asia/Dubai", ...options }).format(d);
}

const DATE: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit", year: "numeric" };
const DATE_TIME: Intl.DateTimeFormatOptions = { ...DATE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" };

export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Cover the 24 hours up to the start of the current hour, so consecutive
    // reports neither overlap nor leave gaps if the cron starts a few minutes late.
    const until = new Date(Math.floor(Date.now() / HOUR) * HOUR);
    const since = new Date(until.getTime() - 24 * HOUR);

    const { data: sessions, error } = await getSupabase()
      .from("sessions")
      .select("*")
      .gte("created_at", since.toISOString())
      .lt("created_at", until.toISOString());

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const total = sessions?.length ?? 0;

    // No chats in the period: skip the email.
    if (total === 0) {
      console.log("Stats cron: no chats in the last 24 hours, email skipped");
      return NextResponse.json({ ok: true, total, emailSent: false });
    }

    const withEmail = sessions?.filter((s) => s.user_email).length ?? 0;
    const avgMessages = total
      ? Math.round(
          (sessions!.reduce((sum, s) => sum + (s.message_count ?? 0), 0) / total) * 10
        ) / 10
      : 0;

    const leads =
      sessions
        ?.filter((s) => s.user_email)
        .map(
          (s) =>
            `<tr><td>${s.user_name ?? "—"}</td><td><a href="mailto:${s.user_email}">${s.user_email}</a></td><td>${s.message_count}</td></tr>`
        )
        .join("") ?? "";

    const date = formatDubai(until, DATE);
    const period = `${formatDubai(since, DATE_TIME)} – ${formatDubai(until, DATE_TIME)} (Dubai saati)`;

    const html = `
<h2>Edua by Edualist — Günlük İstatistik Raporu</h2>
<p><strong>Dönem:</strong> ${period}</p>
<hr/>
<h3>Genel</h3>
<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse">
  <tr><td>Toplam sohbet</td><td><strong>${total}</strong></td></tr>
  <tr><td>E-posta veren kullanıcı</td><td><strong>${withEmail}</strong></td></tr>
  <tr><td>Ortalama mesaj sayısı</td><td><strong>${avgMessages}</strong></td></tr>
</table>

${
  withEmail > 0
    ? `
<h3>Leads (E-posta verenler)</h3>
<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse">
  <tr><th>Ad</th><th>E-posta</th><th>Mesaj</th></tr>
  ${leads}
</table>
`
    : ""
}
    `.trim();

    const { error: mailError } = await getResend().emails.send({
      from: "Edua <noreply@edubot.com.tr>",
      to: "ceo@edualist.com",
      subject: `Edua Günlük Rapor — ${date}`,
      html,
    });

    if (mailError) {
      return NextResponse.json({ error: mailError }, { status: 500 });
    }

    return NextResponse.json({ ok: true, date, total, withEmail, emailSent: true });
  } catch (e) {
    console.error("Stats cron error:", e);
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
