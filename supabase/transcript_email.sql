-- One email per chat. Run once in the Supabase SQL editor (safe to re-run).
-- Holds the Resend id of the chat's waiting email, so a newer one can replace it.
alter table public.sessions add column if not exists transcript_email_id text;
