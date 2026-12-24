-- School table used by Edua and by /admin/schools.
-- Run once in the Supabase SQL editor (safe to re-run: it never overwrites edited schools).
create table if not exists public.schools (
  id bigint generated always as identity primary key,
  khda_id text unique,
  name text not null,
  -- Decides the inspection authority: KHDA for Dubai, ADEK for Abu Dhabi (including Al Ain and Al Dhafra)
  emirate text not null check (emirate in ('Dubai', 'Abu Dhabi')),
  area text,
  rating text check (rating in ('outstanding', 'very-good', 'good', 'acceptable', 'weak', 'very-weak', 'not-inspected-yet')),
  rating_year text,
  curricula text[] not null default '{}',
  grades text,                          -- for example "FS1 to Year 13"
  fees jsonb not null default '[]',     -- [{"grade": "Year 5", "aed": 62000}]
  fees_year text,                       -- for example "2026-27"
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  website text,
  notes text,                           -- Edua may share these with families
  checked_at date,                      -- set when Edualist approves the details
  source text,                          -- internal: where the details came from
  updated_at timestamptz not null default now(),
  unique (emirate, name)
);

-- Free text. Empty means not confirmed; start with "None" if the school confirmed it offers nothing.
alter table public.schools add column if not exists turkish_support text;
alter table public.schools add column if not exists special_needs_support text;

-- Free text: Edualist worked with, visited or placed a student at this school. Edua may share it with families.
alter table public.schools add column if not exists edualist_experience text;

-- Only the server (service role) may use the table.
alter table public.schools enable row level security;
revoke all on table public.schools from public, anon, authenticated;
grant select, insert, update, delete on table public.schools to service_role;

-- Start from the KHDA list already in "documents".
insert into public.schools (khda_id, name, emirate, area, rating, rating_year, source)
select
  substring(url from '[?&]Id=([0-9]+)'),
  trim(school_name),
  'Dubai',
  initcap(metadata->>'area'),
  nullif(metadata->>'rating', 'unknown'),
  metadata->>'rating_year',
  'KHDA directory, June 2026'
from public.documents
where source = 'khda' and school_name is not null
on conflict do nothing;

-- Abu Dhabi schools rated Outstanding by ADEK, from press reports of the Irtiqa'a results.
-- Fees are the lowest and highest year groups only. Not approved yet: check each one in /admin/schools.
insert into public.schools (name, emirate, area, rating, rating_year, curricula, fees, fees_year, source)
values
  ('American Community School of Abu Dhabi', 'Abu Dhabi', 'Saadiyat Island', 'outstanding', '2022-23', '{"American"}', '[{"grade": "KG1", "aed": 56526}, {"grade": "Grade 12", "aed": 99060}]', '2025-26', 'The National, 23 July 2025; Yalla Abu Dhabi Life, 6 October 2025'),
  ('Bateen World Academy', 'Abu Dhabi', 'Al Manhal', 'outstanding', '2024-25', '{"British","IB"}', '[{"grade": "FS1", "aed": 54000}, {"grade": "Year 13", "aed": 75310}]', '2025-26', 'The National, 23 July 2025; Yalla Abu Dhabi Life, 6 October 2025'),
  ('Brighton College Al Ain', 'Abu Dhabi', 'Al Ain', 'outstanding', '2022-23', '{"British"}', '[{"grade": "FS1", "aed": 55090}, {"grade": "Year 13", "aed": 90630}]', '2025-26', 'The National, 23 July 2025; Yalla Abu Dhabi Life, 6 October 2025'),
  ('British International School Abu Dhabi', 'Abu Dhabi', 'Zayed City', 'outstanding', '2025-26', '{"British","IB"}', '[{"grade": "FS1", "aed": 54204}, {"grade": "Year 13", "aed": 76952}]', '2025-26', 'The National, 23 July 2025; Yalla Abu Dhabi Life, 6 October 2025; Yalla Abu Dhabi Life, 27 March 2026'),
  ('British School Al Khubairat', 'Abu Dhabi', 'Al Mushrif', 'outstanding', '2022-23', '{"British"}', '[{"grade": "FS1", "aed": 51410}, {"grade": "Year 13", "aed": 74560}]', '2025-26', 'The National, 23 July 2025; Yalla Abu Dhabi Life, 6 October 2025'),
  ('Canadian International School', 'Abu Dhabi', 'Khalifa City', 'outstanding', '2023-24', '{"Canadian"}', '[{"grade": "KG1", "aed": 39010}, {"grade": "Grade 12", "aed": 51820}]', '2025-26', 'The National, 23 July 2025; Yalla Abu Dhabi Life, 6 October 2025'),
  ('Cranleigh Abu Dhabi', 'Abu Dhabi', 'Saadiyat Island', 'outstanding', '2022-23', '{"British"}', '[{"grade": "Pre-school", "aed": 71500}, {"grade": "Year 13", "aed": 105980}]', '2025-26', 'The National, 23 July 2025; Yalla Abu Dhabi Life, 6 October 2025'),
  ('Merryland International School', 'Abu Dhabi', 'Mussaffah', 'outstanding', '2022-23', '{"British"}', '[{"grade": "KG1", "aed": 26200}, {"grade": "Grade 12", "aed": 46220}]', '2025-26', 'The National, 23 July 2025; Yalla Abu Dhabi Life, 6 October 2025'),
  ('Muna British Academy', 'Abu Dhabi', 'Al Danah', 'outstanding', '2022-23', '{"British"}', '[{"grade": "FS1", "aed": 50936}, {"grade": "Year 7", "aed": 56538}]', '2025-26', 'The National, 23 July 2025; Yalla Abu Dhabi Life, 6 October 2025'),
  ('Repton Foundation School (Rose Campus)', 'Abu Dhabi', 'Al Reem Island', 'outstanding', '2024-25', '{"British"}', '[{"grade": "FS1", "aed": 63740}, {"grade": "Year 2", "aed": 70700}]', '2025-26', 'The National, 23 July 2025; Yalla Abu Dhabi Life, 6 October 2025'),
  ('Sheikh Zayed Private Academy for Boys', 'Abu Dhabi', 'Al Khalidiyah', 'outstanding', '2024-25', '{"American","UAE National"}', '[{"grade": "Pre-school", "aed": 45000}, {"grade": "Grade 12", "aed": 78050}]', '2025-26', 'The National, 23 July 2025; Yalla Abu Dhabi Life, 6 October 2025'),
  ('Sheikh Zayed Private Academy for Girls', 'Abu Dhabi', 'Al Manhal', 'outstanding', '2024-25', '{"American","UAE National"}', '[{"grade": "Pre-school", "aed": 33910}, {"grade": "Grade 12", "aed": 78160}]', '2025-26', 'The National, 23 July 2025; Yalla Abu Dhabi Life, 6 October 2025'),
  ('Yasmina British Academy', 'Abu Dhabi', 'Khalifa City', 'outstanding', '2022-23', '{"British"}', '[{"grade": "FS1", "aed": 49740}, {"grade": "Year 13", "aed": 67270}]', '2025-26', 'The National, 23 July 2025; Yalla Abu Dhabi Life, 6 October 2025')
on conflict do nothing;
