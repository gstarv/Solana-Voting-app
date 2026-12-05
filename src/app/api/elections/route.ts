import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type ElectionStatus = 'draft' | 'scheduled' | 'open' | 'closed' | 'archived'

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}

export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Sign in to view elections.' }, { status: 401 })

    const organizationId = new URL(request.url).searchParams.get('organizationId')
    let query = supabase
      .from('elections')
      .select('id, organization_id, title, description, status, starts_at, ends_at, voting_model, eligibility_rules, program_id, election_address, published_at, closed_at, created_at, organization:organizations(id, name, slug, status)')
      .order('starts_at', { ascending: true, nullsFirst: false })

    if (organizationId) {
      if (!isUuid(organizationId)) return NextResponse.json({ error: 'Invalid organization ID.' }, { status: 400 })
      query = query.eq('organization_id', organizationId)
    }

    const { data, error } = await query
    if (error) return NextResponse.json({ error: 'Could not load elections.' }, { status: 500 })
    return NextResponse.json({ elections: data ?? [] })
  } catch {
    return NextResponse.json({ error: 'Election service is unavailable.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Sign in to manage elections.' }, { status: 401 })

    let body: Record<string, unknown>
    try { body = await request.json() } catch { return NextResponse.json({ error: 'Request must contain valid JSON.' }, { status: 400 }) }

    const organizationId = typeof body.organizationId === 'string' ? body.organizationId : ''
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const description = typeof body.description === 'string' ? body.description.trim() : ''
    const startsAt = typeof body.startsAt === 'string' && body.startsAt ? body.startsAt : null
    const endsAt = typeof body.endsAt === 'string' && body.endsAt ? body.endsAt : null

    if (!isUuid(organizationId)) return NextResponse.json({ error: 'A valid organization is required.' }, { status: 400 })
    if (title.length < 3 || title.length > 160) return NextResponse.json({ error: 'Title must be 3–160 characters.' }, { status: 400 })
    if (description.length > 5000) return NextResponse.json({ error: 'Description must be 5,000 characters or fewer.' }, { status: 400 })

    let start: Date | null = null
    let end: Date | null = null
    if (startsAt) { start = new Date(startsAt); if (Number.isNaN(start.getTime())) return NextResponse.json({ error: 'Invalid start date.' }, { status: 400 }) }
    if (endsAt) { end = new Date(endsAt); if (Number.isNaN(end.getTime())) return NextResponse.json({ error: 'Invalid end date.' }, { status: 400 }) }
    if (start && end && end <= start) return NextResponse.json({ error: 'The election end date must be after its start date.' }, { status: 400 })

    const { data: organization, error: organizationError } = await supabase
      .from('organizations')
      .select('id, status')
      .eq('id', organizationId)
      .maybeSingle()
    if (organizationError) return NextResponse.json({ error: 'Could not verify the organization.' }, { status: 500 })
    if (!organization) return NextResponse.json({ error: 'Organization not found.' }, { status: 404 })
    if (organization.status !== 'approved') return NextResponse.json({ error: 'Only approved organizations can create elections.' }, { status: 403 })

    const { data: membership, error: membershipError } = await supabase
      .from('organization_members')
      .select('role')
      .eq('organization_id', organizationId)
      .eq('user_id', user.id)
      .maybeSingle()
    if (membershipError) return NextResponse.json({ error: 'Could not verify organization access.' }, { status: 500 })
    if (!membership || !['owner', 'admin', 'election_manager'].includes(membership.role)) {
      return NextResponse.json({ error: 'You do not have permission to create elections for this organization.' }, { status: 403 })
    }

    const { data, error } = await supabase.from('elections').insert({
      organization_id: organizationId,
      title,
      description,
      status: 'draft',
      starts_at: start?.toISOString() ?? null,
      ends_at: end?.toISOString() ?? null,
      voting_model: 'onchain_public',
      eligibility_rules: {},
      created_by: user.id,
    }).select('id, organization_id, title, description, status, starts_at, ends_at, voting_model, created_at').single()

    if (error) return NextResponse.json({ error: 'Could not create the election.' }, { status: 500 })
    return NextResponse.json({ election: data }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Election service is unavailable.' }, { status: 503 })
  }
}
