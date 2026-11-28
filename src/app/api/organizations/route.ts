import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const slugify = (value: string) => value
  .normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 60)

const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
const isValidUrl = (value: string) => {
  if (!value) return true
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Sign in to view organizations.' }, { status: 401 })

    const { data, error } = await supabase
      .from('organizations')
      .select('id, name, slug, description, website_url, contact_email, status, review_note, created_at, updated_at, created_by')
      .order('created_at', { ascending: false })

    if (error) return NextResponse.json({ error: 'Could not load organizations.' }, { status: 500 })
    return NextResponse.json({ organizations: data ?? [], isPlatformAdmin: user.app_metadata?.role === 'admin' })
  } catch {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Sign in before submitting an organization.' }, { status: 401 })

    let body: Record<string, unknown>
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Request must contain valid JSON.' }, { status: 400 })
    }

    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const description = typeof body.description === 'string' ? body.description.trim() : ''
    const contactEmail = typeof body.contactEmail === 'string' ? body.contactEmail.trim().toLowerCase() : ''
    const websiteUrl = typeof body.websiteUrl === 'string' ? body.websiteUrl.trim() : ''
    const slug = slugify(name)

    if (name.length < 2 || name.length > 120 || !slug) {
      return NextResponse.json({ error: 'Organization name must be 2–120 characters and include letters or numbers.' }, { status: 400 })
    }
    if (description.length > 2000) return NextResponse.json({ error: 'Description must be 2,000 characters or fewer.' }, { status: 400 })
    if (!isValidEmail(contactEmail) || contactEmail.length > 254) return NextResponse.json({ error: 'Enter a valid contact email address.' }, { status: 400 })
    if (websiteUrl.length > 2048 || !isValidUrl(websiteUrl)) return NextResponse.json({ error: 'Website must be a valid HTTP or HTTPS URL.' }, { status: 400 })

    const { data, error } = await supabase.from('organizations').insert({
      name,
      slug,
      description,
      contact_email: contactEmail,
      website_url: websiteUrl || null,
      created_by: user.id,
      status: 'pending',
    }).select('id, name, slug, description, website_url, contact_email, status, review_note, created_at, updated_at, created_by').single()

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: 'An organization with this name or a pending application already exists.' }, { status: 409 })
      }
      return NextResponse.json({ error: 'Could not submit the application. Please try again.' }, { status: 400 })
    }

    return NextResponse.json({ organization: data }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 })
  }
}
