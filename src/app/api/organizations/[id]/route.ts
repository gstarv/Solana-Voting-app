import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type Context = { params: Promise<{ id: string }> }

export async function GET(_request: Request, { params }: Context) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Sign in to access this organization.' }, { status: 401 })

    const { id } = await params
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      return NextResponse.json({ error: 'Invalid organization ID.' }, { status: 400 })
    }

    const { data: organization, error: organizationError } = await supabase
      .from('organizations')
      .select('id, name, slug, description, website_url, contact_email, status, created_at')
      .eq('id', id)
      .maybeSingle()

    if (organizationError) return NextResponse.json({ error: 'Could not load this organization.' }, { status: 500 })
    if (!organization) return NextResponse.json({ error: 'Organization not found.' }, { status: 404 })

    const { data: membership, error: membershipError } = await supabase
      .from('organization_members')
      .select('role')
      .eq('organization_id', id)
      .eq('user_id', user.id)
      .maybeSingle()

    if (membershipError) return NextResponse.json({ error: 'Could not verify organization access.' }, { status: 500 })
    if (!membership) return NextResponse.json({ error: 'You are not a member of this organization.' }, { status: 403 })

    return NextResponse.json({ organization, membership })
  } catch {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 })
  }
}
