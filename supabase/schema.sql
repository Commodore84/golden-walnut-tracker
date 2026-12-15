-- Golden Walnut Tracker cloud foundation. Apply in Supabase SQL Editor as project owner.
-- Nothing in the app uploads farms until the separately reviewed sync implementation.
create table if not exists public.tracker_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 1 check (revision > 0),
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  constraint tracker_saves_format check (
    payload->>'app' = 'walnut-companion'
    and payload->>'version' = '2'
    and jsonb_typeof(payload->'farms') = 'array'
    and jsonb_array_length(payload->'farms') between 1 and 100
    and jsonb_typeof(payload->'current') = 'number'
    and octet_length(payload::text) <= 2097152
  )
);
create table if not exists public.tracker_save_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  revision bigint not null check (revision > 0),
  payload jsonb not null,
  created_at timestamptz not null default now(),
  unique(user_id,revision)
);
create index if not exists tracker_save_history_user_recent
  on public.tracker_save_history(user_id, revision desc);
alter table public.tracker_saves enable row level security;
alter table public.tracker_save_history enable row level security;
-- No anonymous or direct user mutations. Writes must use the checked RPC below.
revoke all on public.tracker_saves from public, anon, authenticated;
revoke all on public.tracker_save_history from public, anon, authenticated;
grant select on public.tracker_saves to authenticated;
grant select on public.tracker_save_history to authenticated;
drop policy if exists own_tracker_saves_read on public.tracker_saves;
create policy own_tracker_saves_read on public.tracker_saves
 for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists own_tracker_history_read on public.tracker_save_history;
create policy own_tracker_history_read on public.tracker_save_history
 for select to authenticated using (user_id = (select auth.uid()));

-- Compare-and-swap prevents stale clients from clobbering cloud saves.
-- A mismatch raises an error; no automatic merge or overwrite is allowed.
create or replace function public.save_tracker_snapshot(
 p_expected_revision bigint, p_payload jsonb
) returns bigint
language plpgsql security definer set search_path = ''
as $$
declare v_user uuid := (select auth.uid());
        v_current bigint;
        v_next bigint;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if p_expected_revision is null or p_expected_revision < 0 then
   raise exception 'Invalid expected revision' using errcode='22023';
 end if;
 if p_payload is null
    or p_payload->>'app' is distinct from 'walnut-companion'
    or p_payload->>'version' is distinct from '2'
    or jsonb_typeof(p_payload->'farms') is distinct from 'array'
    or jsonb_array_length(p_payload->'farms') not between 1 and 100
    or jsonb_typeof(p_payload->'current') is distinct from 'number'
    or octet_length(p_payload::text) > 2097152 then
   raise exception 'Invalid tracker backup payload' using errcode='22023';
 end if;
 -- Serialize requests for this account, including competing first inserts.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_user::text, 0));
 select revision into v_current from public.tracker_saves where user_id=v_user for update;
 if v_current is null then
   if p_expected_revision <> 0 then raise exception 'Revision conflict' using errcode='40001'; end if;
   v_next:=1;
   insert into public.tracker_saves(user_id,revision,payload)
     values(v_user,v_next,p_payload);
 else
   if p_expected_revision <> v_current then raise exception 'Revision conflict' using errcode='40001'; end if;
   v_next:=v_current+1;
   update public.tracker_saves set revision=v_next,payload=p_payload,updated_at=now() where user_id=v_user;
 end if;
 insert into public.tracker_save_history(user_id,revision,payload)
   values(v_user,v_next,p_payload);
 delete from public.tracker_save_history
 where user_id=v_user and id in (
   select id from public.tracker_save_history
   where user_id=v_user order by revision desc offset 10
 );
 return v_next;
end $$;
revoke all on function public.save_tracker_snapshot(bigint,jsonb) from public, anon;
grant execute on function public.save_tracker_snapshot(bigint,jsonb) to authenticated;

-- NOTE: Applying this SQL does NOT upload any existing local farms.
-- Verify policies with two separate test users before activating cloud writes.
