import { NextResponse } from 'next/server'

// Do not return a fabricated receipt. A production vote endpoint must verify a
// real signed transaction and enforce election eligibility and ballot policy.
export const runtime = 'nodejs'

export async function POST() {
  return NextResponse.json(
    { error: 'Vote submission is unavailable until production election, eligibility, and ballot privacy controls are implemented.' },
    { status: 503, headers: { 'Cache-Control': 'no-store' } },
  )
}
