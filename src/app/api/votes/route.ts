import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json({
    error: 'Secret-ballot voting is not enabled.',
    reason: 'Eligibility credentials, privacy-preserving proofs, and an audited vote program are required before any ballot may be submitted.',
  }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
}
