'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, Building2, CalendarClock, RefreshCw, ShieldAlert, Vote } from 'lucide-react'
import { ElectionListSkeleton } from '@/app/components/shared/skeleton'

type Election = {
  id: string
  title: string
  description?: string
  status: 'active' | 'upcoming' | 'completed'
  startDate?: string
  endDate?: string
  organizationName?: string
}

export function VotingDemo() {
  const [elections, setElections] = useState<Election[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  const loadElections = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/elections', { cache: 'no-store', signal })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload.error || 'Election service is temporarily unavailable.')
      setElections(Array.isArray(payload.elections) ? payload.elections : [])
    } catch (reason) {
      if (reason instanceof Error && reason.name === 'AbortError') return
      setError(reason instanceof Error ? reason.message : 'Could not load elections. Check your connection and try again.')
      setElections([])
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void loadElections(controller.signal)
    return () => controller.abort()
  }, [loadElections, retryCount])

  return (
    <main className="min-h-screen bg-[#f7f8f4] px-4 pb-16 text-[#17231f] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl pt-6">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#315e45] hover:underline"><ArrowLeft className="h-4 w-4" /> Back to home</Link>

        <header className="mt-8 rounded-[1.75rem] bg-[#173b31] p-6 text-white sm:p-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#e2f79b]"><Vote className="h-3.5 w-3.5" /> Voter portal</span>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-5xl">Elections</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#e0e9e3] sm:text-base">Review published election details and eligibility before voting. Only live elections configured by an approved organization will appear here.</p>
        </header>

        <section className="mt-7" aria-live="polite" aria-busy={loading}>
          {loading ? <ElectionListSkeleton /> : error ? (
            <div role="alert" className="rounded-2xl border border-amber-300 bg-amber-50 p-6 sm:p-8">
              <div className="flex items-start gap-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-amber-800"><AlertCircle className="h-5 w-5" /></span><div className="min-w-0 flex-1"><h2 className="font-semibold text-amber-950">Elections could not be loaded</h2><p className="mt-2 text-sm leading-6 text-amber-900">{error}</p><p className="mt-2 text-xs leading-5 text-amber-900">No vote has been submitted. Please retry later or contact the election administrator.</p><button type="button" onClick={() => setRetryCount((count) => count + 1)} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#173b31] px-4 text-sm font-semibold text-white hover:bg-[#215b47]"><RefreshCw className="h-4 w-4" /> Try again</button></div></div>
            </div>
          ) : elections.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center sm:px-10"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#edf3e9] text-[#426c52]"><CalendarClock className="h-6 w-6" /></span><h2 className="mt-4 text-xl font-semibold">No elections are open</h2><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#52615a]">When an approved organization publishes an election, its verified details and voting dates will appear here. Check back later.</p><Link href="/organizations" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#173b31]/20 px-4 text-sm font-semibold text-[#315e45] hover:bg-[#f1f5ed]">Organization information <ArrowRight className="h-4 w-4" /></Link></div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">{elections.map((election) => <article key={election.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#edf3e9] text-[#426c52]"><Building2 className="h-5 w-5" /></span><div className="min-w-0"><h2 className="font-semibold">{election.title}</h2><p className="mt-1 text-xs text-[#52615a]">{election.organizationName || 'Organization election'}</p></div></div><p className="mt-4 text-sm leading-6 text-[#52615a]">{election.description || 'Review election information and eligibility before proceeding.'}</p><p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-[#52615a]"><CalendarClock className="h-4 w-4" />{election.startDate ? new Date(election.startDate).toLocaleString() : 'Schedule not provided'}</p><div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><span className="rounded-full border border-slate-300 px-2.5 py-1 text-xs font-semibold capitalize">{election.status}</span><span className="inline-flex items-center gap-1 text-xs text-[#52615a]"><ShieldAlert className="h-4 w-4" /> Voting controls will appear when service is ready</span></div></article>)}</div>
          )}
        </section>
        <p className="mt-8 text-center text-xs text-[#52615a]">Voting is unavailable unless an election is published and all eligibility, privacy, and transaction-verification controls are active.</p>
      </div>
    </main>
  )
}
