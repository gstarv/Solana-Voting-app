import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type Context = { params: Promise<{ id: string }> }
const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)

export async function GET(_request: Request, { params }: Context) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Sign in to view this election.' }, { status: 401 })
    const { id } = await params
    if (!isUuid(id)) return NextResponse.json({ error: 'Invalid election ID.' }, { status: 400 })

    const { data: election, error } = await supabase
      .from('elections')
      .select('id, organization_id, title, description, status, starts_at, ends_at, voting_model, eligibility_rules, program_id, election_address, published_at, closed_at, created_at, organization:organizations(id, name, status)')
      .eq('id', id)
      .maybeSingle()
    if (error) return NextResponse.json({ error: 'Could not load this election.' }, { status: 500 })
    if (!election) return NextResponse.json({ error: 'Election not found or you do not have access.' }, { status: 404 })

    const { data: candidates, error: candidateError } = await supabase
      .from('election_candidates')
      .select('id, name, position, department, manifesto, photo_url, display_order')
      .eq('election_id', id)
      .order('display_order', { ascending: true })
    if (candidateError) return NextResponse.json({ error: 'Could not load election candidates.' }, { status: 500 })

    const { data: membership } = await supabase
      .from('organization_members')
      .select('role')
      .eq('organization_id', election.organization_id)
      .eq('user_id', user.id)
      .maybeSingle()

    return NextResponse.json({ election, candidates: candidates ?? [], canManage: Boolean(membership && ['owner', 'admin', 'election_manager'].includes(membership.role)) })
  } catch {
    return NextResponse.json({ error: 'Election service is unavailable.' }, { status: 503 })
  }
}
