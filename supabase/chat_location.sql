-- Approximate location of each chat, from Vercel's estimate. IP addresses are not stored.
-- Run once in the Supabase SQL editor (safe to re-run).
-- Run it before this version goes live: chats are not saved without these columns.
alter table public.sessions add column if not exists city text;
alter table public.sessions add column if not exists country text; -- two-letter code, such as AE
