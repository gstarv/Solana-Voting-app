import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Sign in to view organizations.' }, { status: 401 })
    const isAdmin = user.app_metadata?.role === 'admin'
    const { data: memberships, error: membershipError } = await supabase
      .from('organization_members')
      .select('organization_id, role')
      .eq('user_id', user.id)
    if (membershipError) return NextResponse.json({ error: 'Could not load organization access.' }, { status: 500 })
    const ids = (memberships ?? []).map((membership) => membership.organization_id)
    let query = supabase.from('organizations')
      .select('id, name, slug, description, website_url, contact_email, status, created_at')
      .order('created_at', { ascending: false })
    if (!isAdmin) {
      if (ids.length === 0) return NextResponse.json({ organizations: [], isPlatformAdmin: false })
      query = query.in('id', ids)
    }
    const { data: organizations, error } = await query
    if (error) return NextResponse.json({ error: 'Could not load organizations.' }, { status: 500 })
    const roleByOrganization = new Map((memberships ?? []).map((item) => [item.organization_id, item.role]))
    return NextResponse.json({ organizations: (organizations ?? []).map((organization) => ({ ...organization, role: roleByOrganization.get(organization.id) ?? (isAdmin ? 'platform_admin' : null) })), isPlatformAdmin: isAdmin })
  } catch {
    return NextResponse.json({ error: 'Organization service is unavailable.' }, { status: 503 })
  }
}
