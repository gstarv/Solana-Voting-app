-- Keep election management useful while preventing any unreviewed ballot from opening.
alter table public.elections alter column voting_model set default 'onchain_private_pending';

-- Authenticated organization members may edit only draft elections. Publishing
-- remains unavailable until the privacy protocol and audited program are ready.
drop policy if exists "organization election managers update" on public.elections;
create policy "organization managers update draft elections only"
  on public.elections for update to authenticated
  using (
    status = 'draft'
    and public.can_manage_organization(organization_id)
  )
  with check (
    status = 'draft'
    and public.can_manage_organization(organization_id)
    and published_by is null
    and published_at is null
  );
