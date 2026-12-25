import { Resend } from "resend";
import { escapeHtml } from "@/lib/escape-html";
import { getPartner, knownAgentId } from "@/lib/partners";
import { checkRateLimit } from "@/lib/rate-limit";
import { getSupabase } from "@/lib/supabase";
import { isContact, isEmail, MAX_SUMMARY_CHARS } from "@/lib/summary";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Emails the summary the family approved. The recipient always comes from the agency settings. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const partner = await getPartner(body?.partner);
  const name = text(body?.name).replace(/\s+/g, " ");
  const contact = text(body?.contact);
  const summary = text(body?.summary);
  const sessionId = text(body?.sessionId);

  if (
    !partner ||
    body?.consent !== true ||
    !name ||
    name.length > 100 ||
    !isContact(contact) ||
    !summary ||
    summary.length > MAX_SUMMARY_CHARS ||
    !UUID.test(sessionId)
  ) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  if (await checkRateLimit(req.headers, "share", { partner, onFailure: "block" })) {
    return Response.json({ error: "limit" }, { status: 429 });
  }

  const agentId = knownAgentId(partner, body.agent);
  const recipient = agentId ? partner.agents[agentId] : partner;

  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: "Edua by Edualist <noreply@edubot.com.tr>",
      to: recipient.email,
      ...(isEmail(contact) && { replyTo: contact }),
      subject: `School summary from ${name}`,
      html: `
<p>Hello ${escapeHtml(recipient.name)},</p>
<p>A client has shared their school needs with you through Edua by Edualist.</p>
<p><strong>Name:</strong> ${escapeHtml(name)}<br/><strong>Contact:</strong> ${escapeHtml(contact)}</p>
<pre style="font-family:sans-serif;white-space:pre-wrap;line-height:1.6">${escapeHtml(summary)}</pre>
<p>The client reviewed this summary and agreed to send it to you. Please use it only to help with their home search. Families should confirm school fees, places and ratings with the school.</p>
      `.trim(),
    });
    if (error) throw new Error(error.message);
  } catch (e) {
    console.error("Summary email failed:", e);
    return Response.json({ error: "failed" }, { status: 502 });
  }

  // The email has gone, so a tracking failure must not look like a failed send.
  try {
    const { error } = await getSupabase()
      .from("sessions")
      .update({ summary_shared_at: new Date().toISOString() })
      .eq("session_id", sessionId)
      .eq("partner", partner.slug);
    if (error) console.error("Summary share not recorded:", error.code, error.message);
  } catch (e) {
    console.error("Summary share not recorded:", e);
  }

  return Response.json({ ok: true });
}
