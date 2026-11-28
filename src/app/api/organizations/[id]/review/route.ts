import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type ReviewContext = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, { params }: ReviewContext) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
    if (user.app_metadata?.role !== 'admin') return NextResponse.json({ error: 'Platform administrator access required.' }, { status: 403 })

    const { id } = await params
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      return NextResponse.json({ error: 'Invalid organization ID.' }, { status: 400 })
    }

    let body: Record<string, unknown>
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Request must contain valid JSON.' }, { status: 400 })
    }
    const status = body.status
    const reviewNote = typeof body.reviewNote === 'string' ? body.reviewNote.trim() : ''
    if (status !== 'approved' && status !== 'rejected') return NextResponse.json({ error: 'Choose approved or rejected.' }, { status: 400 })
    if (reviewNote.length > 2000) return NextResponse.json({ error: 'Review note must be 2,000 characters or fewer.' }, { status: 400 })

    const { data: organization, error: updateError } = await supabase
      .from('organizations')
      .update({ status, review_note: reviewNote, reviewed_by: user.id, reviewed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('status', 'pending')
      .select('id, name, slug, status, created_by, review_note, reviewed_at')
      .maybeSingle()

    if (updateError) return NextResponse.json({ error: 'Could not review this application.' }, { status: 400 })
    if (!organization) return NextResponse.json({ error: 'Application was not found or has already been reviewed.' }, { status: 409 })

    if (status === 'approved') {
      const { error: memberError } = await supabase.from('organization_members').upsert({
        organization_id: organization.id,
        user_id: organization.created_by,
        role: 'owner',
        added_by: user.id,
      }, { onConflict: 'organization_id,user_id' })

      if (memberError) {
        // Keep the application pending if owner membership could not be granted.
        await supabase.from('organizations').update({ status: 'pending', review_note: '', reviewed_by: null, reviewed_at: null }).eq('id', id)
        return NextResponse.json({ error: 'Approval could not grant owner access. The application remains pending.' }, { status: 500 })
      }
    }

    return NextResponse.json({ organization })
  } catch {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 })
  }
}
