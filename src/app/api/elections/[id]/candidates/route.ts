import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type Context = { params: Promise<{ id: string }> }
const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)

export async function POST(request: Request, { params }: Context) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Sign in to manage candidates.' }, { status: 401 })
    const { id: electionId } = await params
    if (!isUuid(electionId)) return NextResponse.json({ error: 'Invalid election ID.' }, { status: 400 })

    let body: Record<string, unknown>
    try { body = await request.json() } catch { return NextResponse.json({ error: 'Request must contain valid JSON.' }, { status: 400 }) }
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const position = typeof body.position === 'string' ? body.position.trim() : ''
    const department = typeof body.department === 'string' ? body.department.trim() : ''
    const manifesto = typeof body.manifesto === 'string' ? body.manifesto.trim() : ''
    const photoUrl = typeof body.photoUrl === 'string' ? body.photoUrl.trim() : ''
    if (name.length < 2 || name.length > 120) return NextResponse.json({ error: 'Candidate name must be 2–120 characters.' }, { status: 400 })
    if (position.length < 2 || position.length > 120) return NextResponse.json({ error: 'Position must be 2–120 characters.' }, { status: 400 })
    if (department.length > 160 || manifesto.length > 5000) return NextResponse.json({ error: 'Department or manifesto exceeds the allowed length.' }, { status: 400 })
    if (photoUrl) {
      try { const url = new URL(photoUrl); if (!['https:', 'http:'].includes(url.protocol)) throw new Error() }
      catch { return NextResponse.json({ error: 'Photo URL must be a valid HTTP or HTTPS URL.' }, { status: 400 }) }
    }

    const { data: election, error: electionError } = await supabase
      .from('elections')
      .select('id, organization_id, status')
      .eq('id', electionId)
      .maybeSingle()
    if (electionError) return NextResponse.json({ error: 'Could not verify election access.' }, { status: 500 })
    if (!election) return NextResponse.json({ error: 'Election not found.' }, { status: 404 })
    if (election.status !== 'draft') return NextResponse.json({ error: 'Candidates can only be changed while an election is a draft.' }, { status: 409 })

    const { data: organization, error: organizationError } = await supabase
      .from('organizations')
      .select('status')
      .eq('id', election.organization_id)
      .maybeSingle()
    if (organizationError) return NextResponse.json({ error: 'Could not verify organization status.' }, { status: 500 })
    if (organization?.status !== 'approved') return NextResponse.json({ error: 'Organization approval is required.' }, { status: 403 })

    const { data: membership, error: membershipError } = await supabase
      .from('organization_members')
      .select('role')
      .eq('organization_id', election.organization_id)
      .eq('user_id', user.id)
      .maybeSingle()
    if (membershipError) return NextResponse.json({ error: 'Could not verify organization access.' }, { status: 500 })
    if (!membership || !['owner', 'admin', 'election_manager'].includes(membership.role)) return NextResponse.json({ error: 'You do not have permission to manage this election.' }, { status: 403 })

    const { data: current, error: currentError } = await supabase
      .from('election_candidates')
      .select('display_order')
      .eq('election_id', electionId)
      .order('display_order', { ascending: false })
      .limit(1)
    if (currentError) return NextResponse.json({ error: 'Could not determine candidate order.' }, { status: 500 })
    const displayOrder = (current?.[0]?.display_order ?? -1) + 1
    const { data, error } = await supabase.from('election_candidates').insert({
      election_id: electionId,
      name,
      position,
      department,
      manifesto,
      photo_url: photoUrl || null,
      display_order: displayOrder,
    }).select('id, name, position, department, manifesto, photo_url, display_order').single()
    if (error) return NextResponse.json({ error: 'Could not save this candidate.' }, { status: 500 })
    return NextResponse.json({ candidate: data }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Election service is unavailable.' }, { status: 503 })
  }
}
