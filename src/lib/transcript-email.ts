import { Resend } from "resend";
import { getSupabase } from "@/lib/supabase";

/** How long a chat must be quiet before its email goes out. */
const QUIET_MS = 30 * 60 * 1000;

/**
 * Emails a chat to Edualist once it has gone quiet. The visitor may leave and come
 * back many times: each new email replaces the one still waiting for the same chat.
 */
export async function sendTranscript(sessionId: string | null, subject: string, html: string) {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const email = { from: "Edua <noreply@edubot.com.tr>", to: "ceo@edualist.com", subject, html };

  const sendNow = async () => {
    const { error } = await resend.emails.send(email);
    if (error) throw new Error(error.message);
  };

  if (!sessionId) return sendNow();

  const sessions = () => getSupabase().from("sessions");
  const { data: session, error: readError } = await sessions()
    .select("transcript_email_id")
    .eq("session_id", sessionId)
    .maybeSingle();
  if (readError) {
    // Without the id the email could not be replaced later (e.g. supabase/transcript_email.sql has not been run)
    console.error("Transcript email not delayed:", readError.code, readError.message);
    return sendNow();
  }

  const { data, error } = await resend.emails.send({
    ...email,
    scheduledAt: new Date(Date.now() + QUIET_MS).toISOString(),
  });
  if (error) throw new Error(error.message);

  // Upsert: the visitor may leave before the first reply, when the chat is not saved yet
  const { error: saveError } = await sessions().upsert(
    { session_id: sessionId, transcript_email_id: data.id },
    { onConflict: "session_id" }
  );
  if (saveError) console.error("Transcript email id not saved:", saveError.code, saveError.message);

  // Last, so that a failure above still leaves the earlier email in place
  const previous = session?.transcript_email_id;
  if (previous) {
    const { error: cancelError } = await resend.emails.cancel(previous);
    // Expected when the earlier email has already gone out
    if (cancelError) console.warn("Earlier transcript email not cancelled:", cancelError.message);
  }
}
