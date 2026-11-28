# Organization onboarding

Apply at `/organizations` after signing in. Applications are private to the applicant and platform administrators while pending. A platform administrator can approve or reject an application from the same page. Approval creates an `owner` membership for the applicant; approval does not yet publish or create elections.

## Setup

Apply the migration `supabase/migrations/20261128000100_organization_onboarding.sql` using the Supabase CLI or SQL editor. Platform administrators must have the trusted Supabase Auth `app_metadata.role` claim set to `admin`; never grant this role through user-editable metadata. The review endpoint verifies that claim and RLS independently enforces it.

This change adds an organization application/review foundation. Member invitations, election creation scoped to organizations, and notification delivery are separate follow-up work.
