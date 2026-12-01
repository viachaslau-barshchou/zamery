-- Journal for one signed-in user. Photos live in the private "photos" bucket.
-- Apply in the Supabase SQL editor. The publishable key stays in the browser;
-- these policies are what keep rows and files private.

create table if not exists public.entries (
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  kind text not null check (kind in ('measure', 'photo', 'both')),
  note text not null default '',
  values jsonb not null default '{}'::jsonb,
  photos jsonb not null default '[]'::jsonb,
  primary key (user_id, date)
);

create table if not exists public.account (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.account add column if not exists goal_metric text;
alter table public.account add column if not exists goal_value numeric;
alter table public.account add column if not exists remind_weekday smallint;
alter table public.account drop constraint if exists account_remind_weekday_check;
alter table public.account add constraint account_remind_weekday_check
  check (remind_weekday is null or remind_weekday between 0 and 6);

alter table public.entries enable row level security;
alter table public.account enable row level security;

drop policy if exists entries_select on public.entries;
drop policy if exists entries_insert on public.entries;
drop policy if exists entries_update on public.entries;
drop policy if exists entries_delete on public.entries;
drop policy if exists account_select on public.account;
drop policy if exists account_insert on public.account;
drop policy if exists account_update on public.account;
drop policy if exists account_delete on public.account;

create policy entries_select on public.entries
  for select to authenticated
  using (auth.uid() = user_id);

create policy entries_insert on public.entries
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy entries_update on public.entries
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy entries_delete on public.entries
  for delete to authenticated
  using (auth.uid() = user_id);

create policy account_select on public.account
  for select to authenticated
  using (auth.uid() = user_id);

create policy account_insert on public.account
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy account_update on public.account
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy account_delete on public.account
  for delete to authenticated
  using (auth.uid() = user_id);

grant usage on schema public to anon, authenticated;
revoke all on public.entries from anon, public;
revoke all on public.account from anon, public;
grant select, insert, update, delete on public.entries to authenticated;
grant select, insert, update, delete on public.account to authenticated;
revoke truncate, trigger, references on public.entries from authenticated;
revoke truncate, trigger, references on public.account from authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists photos_select on storage.objects;
drop policy if exists photos_insert on storage.objects;
drop policy if exists photos_update on storage.objects;
drop policy if exists photos_delete on storage.objects;

create policy photos_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy photos_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy photos_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy photos_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
