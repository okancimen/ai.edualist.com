-- Usage limits for Edua. Run once in the Supabase SQL editor (safe to re-run).
create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

create index if not exists rate_limits_window_start_idx
  on public.rate_limits (window_start);

alter table public.rate_limits enable row level security;

-- Counts one hit against each limit in order and stops at the first one exceeded.
-- Returns that limit's position (1-based), or 0 if the request is allowed.
create or replace function public.hit_rate_limits(
  p_keys text[],
  p_window_seconds integer[],
  p_limits integer[]
) returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_window timestamptz;
  v_count integer;
begin
  delete from public.rate_limits where window_start < now() - interval '2 days';

  for i in 1 .. coalesce(array_length(p_keys, 1), 0) loop
    v_window := to_timestamp(
      floor(extract(epoch from now()) / p_window_seconds[i]) * p_window_seconds[i]
    );

    insert into public.rate_limits as r (key, window_start, count)
    values (p_keys[i], v_window, 1)
    on conflict (key, window_start) do update set count = r.count + 1
    returning r.count into v_count;

    if v_count > p_limits[i] then
      return i;
    end if;
  end loop;

  return 0;
end;
$$;

-- Only the server (service role) may use the counter.
revoke all on table public.rate_limits from public, anon, authenticated;
revoke all on function public.hit_rate_limits(text[], integer[], integer[]) from public, anon, authenticated;
grant select, insert, update, delete on table public.rate_limits to service_role;
grant execute on function public.hit_rate_limits(text[], integer[], integer[]) to service_role;
