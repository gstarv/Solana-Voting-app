import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json({
    error: 'Secret-ballot result tallying is not enabled.',
  }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
}
