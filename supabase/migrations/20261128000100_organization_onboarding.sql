-- Organization onboarding is intentionally approval-based. Only platform admins may
-- approve/reject applications; the applicant receives the owner membership on approval.

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '' check (char_length(description) <= 2000),
  website_url text,
  contact_email text not null check (char_length(contact_email) <= 254),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_by uuid not null references auth.users(id) on delete restrict,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  review_note text not null default '' check (char_length(review_note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint organization_review_consistency check (
    (status = 'pending' and reviewed_by is null and reviewed_at is null)
    or (status <> 'pending' and reviewed_by is not null and reviewed_at is not null)
  )
);

create unique index if not exists organizations_one_pending_application_per_user
  on public.organizations (created_by) where status = 'pending';
create index if not exists organizations_created_by_idx on public.organizations (created_by);
create index if not exists organizations_status_created_idx on public.organizations (status, created_at desc);

create table if not exists public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'election_manager', 'viewer')),
  added_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create index if not exists organization_members_user_idx on public.organization_members (user_id, organization_id);

-- SECURITY DEFINER avoids recursive RLS evaluation when policies need to determine
-- whether the current user belongs to an organization.
create or replace function public.is_organization_member(target_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = target_organization_id
      and m.user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_organization_member(uuid) from public;
grant execute on function public.is_organization_member(uuid) to authenticated;

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;

drop policy if exists "organizations_read_applicant_member_or_platform_admin" on public.organizations;
create policy "organizations_read_applicant_member_or_platform_admin"
  on public.organizations for select to authenticated
  using (
    created_by = (select auth.uid())
    or public.is_organization_member(id)
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "organizations_submit_pending_application"
  on public.organizations for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
  );

create policy "organizations_platform_admin_review"
  on public.organizations for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "organization_members_read_self_org_or_platform_admin"
  on public.organization_members for select to authenticated
  using (
    user_id = (select auth.uid())
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    or public.is_organization_member(organization_id)
  );

-- Membership changes are performed by the platform-admin review route under the
-- policy below. No direct browser insert/update/delete is granted to ordinary users.
create policy "organization_members_platform_admin_manage"
  on public.organization_members for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

grant select, insert, update on public.organizations to authenticated;
grant select, insert, update, delete on public.organization_members to authenticated;
