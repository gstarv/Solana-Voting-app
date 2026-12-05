import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Sign in to view your eligibility.' }, { status: 401 })
    return NextResponse.json({ error: 'Eligibility has not been configured for an election yet.', credentials: [] }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Eligibility service is unavailable.' }, { status: 503 })
  }
}

export async function POST() {
  return NextResponse.json({
    error: 'Eligibility credential issuance is not enabled.',
    reason: 'Eligibility verification and audited privacy-preserving credentials must be implemented before voters can receive credentials.',
  }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
}
