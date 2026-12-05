import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json({
    error: 'Eligibility credential issuance is not enabled.',
    reason: 'Organization eligibility must be verified and issued through a trusted, audited service before voting credentials can be created.',
  }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
}
