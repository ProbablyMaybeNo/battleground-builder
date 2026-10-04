-- Paid entitlement is authoritative in the database. Absence of an entitlement
-- means the account can explore, but cannot write or read persistent cloud data.
create table if not exists public.account_entitlements (
  user_id uuid primary key references auth.users (id) on delete cascade,
  status text not null check (status in ('active', 'inactive', 'past_due', 'cancelled')),
  provider text,
  provider_customer_id text,
  provider_subscription_id text,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.account_entitlements enable row level security;
revoke all on table public.account_entitlements from anon, authenticated;
grant select on table public.account_entitlements to authenticated;
drop policy if exists "account reads own entitlement" on public.account_entitlements;
create policy "account reads own entitlement"
  on public.account_entitlements for select to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.has_active_subscription()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.account_entitlements e
    where e.user_id = (select auth.uid())
      and e.status = 'active'
      and (e.current_period_end is null or e.current_period_end > now())
  );
$$;
revoke all on function public.has_active_subscription() from public, anon;
grant execute on function public.has_active_subscription() to authenticated;

-- Named individual saves: boards, units, teams, equipment, mechanics, battles,
-- simulation batches, experiments, and other user-authored records.
create table if not exists public.account_saved_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  item_type text not null check (item_type in (
    'board', 'unit', 'team', 'equipment', 'stat', 'faction', 'mechanic',
    'check_run', 'battle', 'simulation_batch', 'experiment', 'content_library', 'other'
  )),
  name text not null check (length(name) between 1 and 160),
  payload jsonb not null check (jsonb_typeof(payload) in ('object', 'array')),
  object_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint account_saved_items_size_limit check (octet_length(payload::text) <= 5000000),
  constraint account_saved_items_payload_location check (object_path is null or payload = '{}'::jsonb)
);
alter table public.account_saved_items add column if not exists object_path text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'account_saved_items_payload_location') then
    alter table public.account_saved_items add constraint account_saved_items_payload_location
      check (object_path is null or payload = '{}'::jsonb);
  end if;
end $$;
create index if not exists account_saved_items_owner_updated_idx
  on public.account_saved_items (owner_id, updated_at desc);

alter table public.account_saved_items enable row level security;
revoke all on table public.account_saved_items from anon, authenticated;
grant select, insert, update, delete on table public.account_saved_items to authenticated;
drop policy if exists "subscriber manages own saved items" on public.account_saved_items;
create policy "subscriber manages own saved items"
  on public.account_saved_items for all to authenticated
  using ((select auth.uid()) = owner_id and (select public.has_active_subscription()))
  with check ((select auth.uid()) = owner_id and (select public.has_active_subscription()));

-- Save Everything creates a named, restorable workspace checkpoint in a private
-- Storage bucket. The object path is always prefixed by the owning auth user ID.
create table if not exists public.account_workspace_saves (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(name) between 1 and 160),
  object_path text not null unique,
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists account_workspace_saves_owner_created_idx
  on public.account_workspace_saves (owner_id, created_at desc);

alter table public.account_workspace_saves enable row level security;
revoke all on table public.account_workspace_saves from anon, authenticated;
grant select, insert, delete on table public.account_workspace_saves to authenticated;
drop policy if exists "subscriber manages own workspace saves" on public.account_workspace_saves;
create policy "subscriber manages own workspace saves"
  on public.account_workspace_saves for all to authenticated
  using ((select auth.uid()) = owner_id and (select public.has_active_subscription()))
  with check ((select auth.uid()) = owner_id and (select public.has_active_subscription()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('account-workspaces', 'account-workspaces', false, 50000000, array['application/gzip'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "subscribers read own workspace objects" on storage.objects;
create policy "subscribers read own workspace objects"
  on storage.objects for select to authenticated
  using (bucket_id = 'account-workspaces'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.has_active_subscription()));
drop policy if exists "subscribers create own workspace objects" on storage.objects;
create policy "subscribers create own workspace objects"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'account-workspaces'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.has_active_subscription()));
drop policy if exists "subscribers update own workspace objects" on storage.objects;
create policy "subscribers update own workspace objects"
  on storage.objects for update to authenticated
  using (bucket_id = 'account-workspaces'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.has_active_subscription()))
  with check (bucket_id = 'account-workspaces'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.has_active_subscription()));
drop policy if exists "subscribers delete own workspace objects" on storage.objects;
create policy "subscribers delete own workspace objects"
  on storage.objects for delete to authenticated
  using (bucket_id = 'account-workspaces'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.has_active_subscription()));

-- Existing one-board storage is kept for backward compatibility but is no
-- longer readable or writable without an active subscription.
drop policy if exists "account reads own board" on public.account_boards;
drop policy if exists "account creates own board" on public.account_boards;
drop policy if exists "account updates own board" on public.account_boards;
drop policy if exists "account deletes own board" on public.account_boards;
create policy "subscriber reads own board"
  on public.account_boards for select to authenticated
  using ((select auth.uid()) = owner_id and (select public.has_active_subscription()));
create policy "subscriber creates own board"
  on public.account_boards for insert to authenticated
  with check ((select auth.uid()) = owner_id and (select public.has_active_subscription()));
create policy "subscriber updates own board"
  on public.account_boards for update to authenticated
  using ((select auth.uid()) = owner_id and (select public.has_active_subscription()))
  with check ((select auth.uid()) = owner_id and (select public.has_active_subscription()));
create policy "subscriber deletes own board"
  on public.account_boards for delete to authenticated
  using ((select auth.uid()) = owner_id and (select public.has_active_subscription()));

comment on table public.account_entitlements is
  'Only trusted billing automation or an operator with service-role access may write subscription entitlements.';
comment on table public.account_saved_items is
  'Individual named saves. RLS requires an active subscription and restricts rows to the owner.';
comment on table public.account_workspace_saves is
  'Named whole-workspace checkpoints whose private gzip payloads live in account-workspaces Storage.';
