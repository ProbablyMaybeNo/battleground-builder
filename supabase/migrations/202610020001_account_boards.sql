-- One private cloud backup per Battleground Builder account.
-- Apply this migration to the Supabase project before enabling account saves.
create table if not exists public.account_boards (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  board jsonb not null check (jsonb_typeof(board) = 'object'),
  updated_at timestamptz not null default now(),
  constraint account_boards_size_limit check (octet_length(board::text) <= 5000000)
);

create or replace function public.touch_account_board_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists account_boards_touch_updated_at on public.account_boards;
create trigger account_boards_touch_updated_at
  before update on public.account_boards
  for each row execute function public.touch_account_board_updated_at();

alter table public.account_boards enable row level security;
revoke all on table public.account_boards from anon, authenticated;
grant select, insert, update, delete on table public.account_boards to authenticated;

drop policy if exists "account reads own board" on public.account_boards;
create policy "account reads own board"
  on public.account_boards for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists "account creates own board" on public.account_boards;
create policy "account creates own board"
  on public.account_boards for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "account updates own board" on public.account_boards;
create policy "account updates own board"
  on public.account_boards for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "account deletes own board" on public.account_boards;
create policy "account deletes own board"
  on public.account_boards for delete to authenticated
  using ((select auth.uid()) = owner_id);

comment on table public.account_boards is
  'One private cloud backup per Battleground Builder account; browser drafts remain local.';
