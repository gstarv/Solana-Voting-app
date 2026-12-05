create table if not exists public.elections (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  title text not null check (char_length(btrim(title)) between 3 and 160),
  description text not null default '' check (char_length(description) <= 5000),
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'open', 'closed', 'archived')),
  starts_at timestamptz,
  ends_at timestamptz,
  voting_model text not null default 'onchain_public' check (voting_model in ('onchain_public', 'onchain_private_pending')),
  eligibility_rules jsonb not null default '{}'::jsonb,
  program_id text,
  election_address text,
  created_by uuid not null references auth.users(id) on delete restrict,
  published_by uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint election_dates_valid check (
    starts_at is null or ends_at is null or ends_at > starts_at
  ),
  constraint election_publish_consistent check (
    (status = 'draft' and published_by is null and published_at is null)
    or (status <> 'draft' and published_by is not null and published_at is not null)
  ),
  constraint election_close_consistent check (
    (status <> 'closed' and closed_at is null)
    or (status = 'closed' and closed_at is not null)
  )
);

create table if not exists public.election_candidates (
  id uuid primary key default gen_random_uuid(),
  election_id uuid not null references public.elections(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 120),
  position text not null check (char_length(btrim(position)) between 2 and 120),
  department text not null default '' check (char_length(department) <= 160),
  manifesto text not null default '' check (char_length(manifesto) <= 5000),
  photo_url text,
  display_order integer not null default 0 check (display_order >= 0),
  created_at timestamptz not null default now(),
  unique (election_id, display_order)
);

create table if not exists public.election_eligibility (
  election_id uuid not null references public.elections(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  eligibility_status text not null default 'eligible' check (eligibility_status in ('eligible', 'blocked', 'voted')),
  verified_by uuid references auth.users(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (election_id, user_id)
);

create table if not exists public.vote_receipts (
  id uuid primary key default gen_random_uuid(),
  election_id uuid not null references public.elections(id) on delete restrict,
  voter_id uuid not null references auth.users(id) on delete restrict,
  wallet_address text not null,
  transaction_signature text not null unique,
  candidate_id uuid references public.election_candidates(id) on delete restrict,
  network text not null check (network in ('devnet', 'testnet', 'mainnet-beta')),
  confirmation_status text not null default 'submitted' check (confirmation_status in ('submitted', 'confirmed', 'finalized', 'failed')),
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (election_id, voter_id)
);

create index if not exists elections_org_status_idx on public.elections (organization_id, status, starts_at, ends_at);
create index if not exists election_candidates_election_order_idx on public.election_candidates (election_id, display_order);
create index if not exists election_eligibility_user_idx on public.election_eligibility (user_id, election_id);
create index if not exists vote_receipts_election_idx on public.vote_receipts (election_id, created_at desc);

alter table public.elections enable row level security;
alter table public.election_candidates enable row level security;
alter table public.election_eligibility enable row level security;
alter table public.vote_receipts enable row level security;

create or replace function public.can_manage_organization(target_organization_id uuid)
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
      and m.role in ('owner', 'admin', 'election_manager')
  ) or coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;
revoke all on function public.can_manage_organization(uuid) from public;
grant execute on function public.can_manage_organization(uuid) to authenticated;

drop policy if exists "approved organization elections readable" on public.elections;
create policy "approved organization elections readable"
  on public.elections for select to authenticated
  using (
    public.can_manage_organization(organization_id)
    or (
      status in ('open', 'closed')
      and exists (
        select 1 from public.organizations o
        where o.id = elections.organization_id and o.status = 'approved'
      )
    )
  );

create policy "organization election managers insert"
  on public.elections for insert to authenticated
  with check (
    public.can_manage_organization(organization_id)
    and status = 'draft'
    and published_by is null
    and published_at is null
  );

create policy "organization election managers update"
  on public.elections for update to authenticated
  using (public.can_manage_organization(organization_id))
  with check (public.can_manage_organization(organization_id));

drop policy if exists "candidate visibility follows election visibility" on public.election_candidates;
create policy "candidate visibility follows election visibility"
  on public.election_candidates for select to authenticated
  using (exists (
    select 1 from public.elections e
    where e.id = election_candidates.election_id
      and (
        public.can_manage_organization(e.organization_id)
        or (
          e.status in ('open', 'closed')
          and exists (select 1 from public.organizations o where o.id = e.organization_id and o.status = 'approved')
        )
      )
  ));

create policy "organization managers manage candidates"
  on public.election_candidates for all to authenticated
  using (exists (
    select 1 from public.elections e
    where e.id = election_candidates.election_id
      and public.can_manage_organization(e.organization_id)
  ))
  with check (exists (
    select 1 from public.elections e
    where e.id = election_candidates.election_id
      and public.can_manage_organization(e.organization_id)
  ));

create policy "election eligibility self or manager read"
  on public.election_eligibility for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.elections e
      where e.id = election_eligibility.election_id
        and public.can_manage_organization(e.organization_id)
    )
  );

create policy "organization managers manage eligibility"
  on public.election_eligibility for all to authenticated
  using (exists (
    select 1 from public.elections e
    where e.id = election_eligibility.election_id
      and public.can_manage_organization(e.organization_id)
  ))
  with check (exists (
    select 1 from public.elections e
    where e.id = election_eligibility.election_id
      and public.can_manage_organization(e.organization_id)
  )));

create policy "voter sees own receipt; manager sees election receipts"
  on public.vote_receipts for select to authenticated
  using (
    voter_id = (select auth.uid())
    or exists (
      select 1 from public.elections e
      where e.id = vote_receipts.election_id
        and public.can_manage_organization(e.organization_id)
    )
  );

create policy "server only receipt inserts"
  on public.vote_receipts for insert to authenticated
  with check (false);
