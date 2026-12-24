-- Agency pilot. Run once in the Supabase SQL editor (safe to re-run).
-- Run it before the agency pages go live: agency chats are not saved without these columns.
alter table public.sessions add column if not exists partner text;
alter table public.sessions add column if not exists partner_agent text;
alter table public.sessions add column if not exists summary_shared_at timestamptz;

create index if not exists sessions_partner_idx
  on public.sessions (partner) where partner is not null;
