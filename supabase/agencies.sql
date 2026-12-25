-- Agencies with their own Edua page at /p/<slug>. Edited at /admin/agencies.
-- Run once in the Supabase SQL editor (safe to re-run: it never overwrites edited agencies).
create table if not exists public.agencies (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  kind text not null default 'agency' check (kind in ('agency', 'relocation', 'publication')),
  signed boolean not null default false,  -- false: preview, so summaries go to Edualist
  email text,                             -- receives summaries once signed
  agents jsonb not null default '{}',     -- {"ayse": {"name": "Ayşe", "email": "ayse@example.com"}}
  daily_messages integer not null default 100 check (daily_messages between 1 and 500),
  color text check (color ~ '^#[0-9a-f]{6}$'),
  logo text,                              -- small image as a data URL, or a path under /public
  trial_ends date,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not signed or email is not null)
);

-- Only the server (service role) may use the table.
alter table public.agencies enable row level security;
revoke all on table public.agencies from public, anon, authenticated;
grant select, insert, update, delete on table public.agencies to service_role;

-- The two pages that already exist.
insert into public.agencies (slug, name, kind, signed, email, agents, logo) values
  ('demo', 'Demo Homes', 'agency', true, 'ceo@edualist.com',
   '{"ayse": {"name": "Ayşe", "email": "ceo@edualist.com"}, "omar": {"name": "Omar", "email": "ceo@edualist.com"}}',
   '/partners/demo.svg'),
  ('dubai-desk', 'The Dubai Desk', 'publication', false, null, '{}', null)
on conflict (slug) do nothing;
