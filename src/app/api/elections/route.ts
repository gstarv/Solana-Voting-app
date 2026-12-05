import { NextResponse } from 'next/server'

// Election persistence, eligibility enforcement, and the production voting
// program are not configured yet. Never publish hard-coded elections as live.
export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json(
    {
      error: 'Election services are not configured yet. No live elections are available.',
      elections: [],
      network: { network: process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet' },
    },
    { status: 503, headers: { 'Cache-Control': 'no-store' } },
  )
}
