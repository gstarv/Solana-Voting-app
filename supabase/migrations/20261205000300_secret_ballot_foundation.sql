-- Privacy-first election foundation.
-- This migration deliberately replaces public voter/candidate receipts.
-- Voter identity and ballot choice must remain separated. Eligibility is verified
-- by the organization, while the on-chain vote is represented by a nullifier.

alter table if exists public.vote_receipts disable row level security;
drop table if exists public.vote_receipts cascade;

drop table if exists public.election_eligibility cascade;

create table if not exists public.election_eligibility_requests (
  id uuid primary key default gen_random_uuid(),
  election_id uuid not null references public.elections(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'verified', 'denied', 'revoked')),
  verification_method text,
  verified_by uuid references auth.users(id) on delete set null,
  verified_at timestamptz,
  denial_reason text check (char_length(denial_reason) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (election_id, user_id)
);

create table if not exists public.election_eligibility_credentials (
  id uuid primary key default gen_random_uuid(),
  election_id uuid not null references public.elections(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  credential_commitment text not null,
  credential_status text not null default 'issued' check (credential_status in ('issued', 'revoked')),
  issued_by uuid references auth.users(id) on delete set null,
  issued_at timestamptz not null default now(),
  revoked_at timestamptz,
  expires_at timestamptz,
  unique (election_id, user_id),
  unique (election_id, credential_commitment)
);

-- The nullifier is the privacy-preserving uniqueness anchor. Its database row
-- must not contain the voter id or candidate choice.
create table if not exists public.election_vote_nullifiers (
  election_id uuid not null references public.elections(id) on delete cascade,
  nullifier text not null,
  transaction_signature text not null unique,
  network text not null check (network in ('devnet', 'testnet', 'mainnet-beta')),
  confirmation_status text not null default 'submitted' check (confirmation_status in ('submitted', 'confirmed', 'finalized', 'failed')),
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (election_id, nullifier)
);

create table if not exists public.election_result_tally (
  election_id uuid not null references public.elections(id) on delete cascade,
  candidate_id uuid not null references public.election_candidates(id) on delete cascade,
  encrypted_tally_commitment text,
  verified_vote_count bigint check (verified_vote_count >= 0),
  calculated_at timestamptz,
  calculation_proof text,
  primary key (election_id, candidate_id)
);

create index if not exists eligibility_request_election_status_idx
  on public.election_eligibility_requests (election_id, status, created_at desc);
create index if not exists eligibility_credentials_status_idx
  on public.election_eligibility_credentials (election_id, credential_status);
create index if not exists vote_nullifiers_election_status_idx
  on public.election_vote_nullifiers (election_id, confirmation_status, created_at desc);

alter table public.election_eligibility_requests enable row level security;
alter table public.election_eligibility_credentials enable row level security;
alter table public.election_vote_nullifiers enable row level security;
alter table public.election_result_tally enable row level security;

-- Eligible voters can inspect their own eligibility request and issued credential
-- commitment, but only election managers may inspect request identities.
create policy "eligibility request self or manager read"
  on public.election_eligibility_requests for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.elections e
      where e.id = election_eligibility_requests.election_id
        and public.can_manage_organization(e.organization_id)
    )
  );

create policy "server only eligibility request writes"
  on public.election_eligibility_requests for insert to authenticated
  with check (false);

create policy "server only eligibility request updates"
  on public.election_eligibility_requests for update to authenticated
  using (false)
  with check (false);

create policy "credential commitment self or manager read"
  on public.election_eligibility_credentials for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.elections e
      where e.id = election_eligibility_credentials.election_id
        and public.can_manage_organization(e.organization_id)
    )
  );

create policy "server only credential writes"
  on public.election_eligibility_credentials for all to authenticated
  using (false)
  with check (false);

-- Public nullifiers are intentionally not linked to identities or choices.
create policy "published election nullifiers readable"
  on public.election_vote_nullifiers for select to authenticated
  using (exists (
    select 1 from public.elections e
    where e.id = election_vote_nullifiers.election_id
      and e.status in ('open', 'closed')
  )));

create policy "server only nullifier writes"
  on public.election_vote_nullifiers for insert to authenticated
  with check (false);

create policy "published election tally readable"
  on public.election_result_tally for select to authenticated
  using (exists (
    select 1 from public.elections e
    where e.id = election_result_tally.election_id
      and e.status = 'closed'
  ));

create policy "server only tally writes"
  on public.election_result_tally for all to authenticated
  using (false)
  with check (false);
