-- Run this entire file in the connected project's Supabase SQL Editor.
-- Uses the existing profiles and website_management_permissions tables.
-- Does not change publications, patents, or their policies/data.
-- On existing installations, conference_date must already be added/backfilled.
-- Rerunning updates Conference constraints/grants without replacing any records.
begin;

create table if not exists public.conferences (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('International', 'Domestic')),
  presentation_type text not null
    check (presentation_type in ('Keynote', 'Invited', 'Oral', 'Poster')),
  entry_text text not null,
  conference_date date not null,
  display_order integer not null default 0,
  is_visible boolean not null default true,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Replace the original named check on existing tables as well as new ones.
-- Match the literal <br> token, never a character class containing b or r.
alter table public.conferences
  drop constraint if exists conferences_entry_text_check;
alter table public.conferences
  add constraint conferences_entry_text_check check (
    entry_text ~ '[^[:space:]]'
    and entry_text !~ E'[\r\n]'
    and entry_text !~ '<br>'
  );

create index if not exists conferences_date_order_idx
  on public.conferences (conference_date desc, display_order asc, id);

-- Match Publications access, including Portal approval and delegated access.
-- No caller-supplied user ID: always check the authenticated user.
create or replace function public.can_manage_conferences()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and lower(btrim(coalesce(p.approval_status::text, 'approved'))) = 'approved'
      and (
        lower(btrim(p.role::text)) in ('professor', 'admin', 'lab_manager')
        or exists (
          select 1 from public.website_management_permissions w
          where w.user_id = p.id
            and w.section = 'publications'
            and w.is_enabled is distinct from false
        )
      )
  );
$$;

revoke all on function public.can_manage_conferences() from public, anon;
grant execute on function public.can_manage_conferences() to authenticated;

create or replace function public.set_conference_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_conference_updated_at() from public, anon;
drop trigger if exists conferences_updated_at on public.conferences;
create trigger conferences_updated_at
  before update on public.conferences
  for each row execute function public.set_conference_updated_at();

alter table public.conferences enable row level security;

revoke all on public.conferences from public, anon, authenticated;
grant select (id, category, presentation_type, entry_text, conference_date, display_order,
  is_visible, created_at) on public.conferences to anon;
grant select, delete on public.conferences to authenticated;
grant insert (category, presentation_type, entry_text, conference_date, display_order,
  is_visible, created_by) on public.conferences to authenticated;
grant update (category, presentation_type, entry_text, conference_date, display_order,
  is_visible) on public.conferences to authenticated;

drop policy if exists conferences_public_read on public.conferences;
create policy conferences_public_read on public.conferences
  for select to anon, authenticated using (is_visible = true);

drop policy if exists conferences_manager_read on public.conferences;
create policy conferences_manager_read on public.conferences
  for select to authenticated using ((select public.can_manage_conferences()));

drop policy if exists conferences_manager_insert on public.conferences;
create policy conferences_manager_insert on public.conferences
  for insert to authenticated
  with check ((select public.can_manage_conferences()) and created_by = (select auth.uid()));

drop policy if exists conferences_manager_update on public.conferences;
create policy conferences_manager_update on public.conferences
  for update to authenticated
  using ((select public.can_manage_conferences()))
  with check ((select public.can_manage_conferences()));

drop policy if exists conferences_manager_delete on public.conferences;
create policy conferences_manager_delete on public.conferences
  for delete to authenticated using ((select public.can_manage_conferences()));

notify pgrst, 'reload schema';
commit;
