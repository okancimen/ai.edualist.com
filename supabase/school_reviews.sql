-- One outside review per school, entered in /admin/schools. Safe to run more than once.
-- Edua uses a review only when its source, link and date are all filled in.
alter table public.schools
  add column if not exists review_summary text,   -- 2-3 lines
  add column if not exists review_rating text,    -- the reviewer's own rating, never the KHDA/ADEK one
  add column if not exists parent_views text,     -- 1-2 lines, no names
  add column if not exists review_source text,
  add column if not exists review_link text,
  add column if not exists review_date date;
