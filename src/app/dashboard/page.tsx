'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, Building2, RefreshCw } from 'lucide-react'
import { LayoutWrapper } from '@/app/components/layout/layout-wrapper'
import { Skeleton } from '@/app/components/shared/skeleton'

type Organization = { id: string; name: string; description: string; status: 'pending' | 'approved' | 'rejected'; created_at: string }

export default function DashboardPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  const loadOrganizations = useCallback(async (signal: AbortSignal) => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/organizations', { cache: 'no-store', signal })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload.error || 'Could not load your organizations.')
      setOrganizations(Array.isArray(payload.organizations) ? payload.organizations : [])
    } catch (reason) {
      if (reason instanceof Error && reason.name === 'AbortError') return
      setError(reason instanceof Error ? reason.message : 'Could not load your organizations. Check your connection and retry.')
      setOrganizations([])
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void loadOrganizations(controller.signal)
    return () => controller.abort()
  }, [attempt, loadOrganizations])

  return <LayoutWrapper><div className="space-y-7 pb-10">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#426c52]">Workspace</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#17231f]">Your organizations</h1><p className="mt-2 text-sm text-[#52615a]">Organization and election information is loaded from your account.</p></div><Link href="/organizations" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#173b31] px-4 text-sm font-semibold text-white hover:bg-[#215b47]">Organization applications <ArrowRight className="h-4 w-4" /></Link></header>
    <section aria-label="Your organizations" aria-busy={loading}>
      {loading ? <div role="status" aria-label="Loading organizations" className="grid gap-4 md:grid-cols-2"><span className="sr-only">Loading your organizations…</span>{[0, 1].map((item) => <div key={item} className="rounded-2xl border border-slate-200 bg-white p-6"><Skeleton className="h-6 w-2/3" /><Skeleton className="mt-4 h-4 w-full" /><Skeleton className="mt-2 h-4 w-1/2" /></div>)}</div> : error ? <div role="alert" className="rounded-2xl border border-rose-300 bg-rose-50 p-5 text-rose-950"><h2 className="font-semibold">We couldn’t load your organization data</h2><p className="mt-2 text-sm">{error}</p><button type="button" onClick={() => setAttempt((value) => value + 1)} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#173b31] px-4 text-sm font-semibold text-white"><RefreshCw className="h-4 w-4" /> Retry</button></div> : organizations.length === 0 ? <div className="rounded-2xl border border-dashed border-[#8da18d] bg-white p-8 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#edf3e9] text-[#426c52]"><Building2 className="h-6 w-6" /></span><h2 className="mt-4 text-lg font-semibold">No organizations yet</h2><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#52615a]">Submit an organization application to get started. Once approved, it will appear here. Your dashboard will show elections when an organization publishes them.</p><Link href="/organizations" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#173b31] px-4 text-sm font-semibold text-white hover:bg-[#215b47]">Apply for an organization <ArrowRight className="h-4 w-4" /></Link></div> : <div className="grid gap-4 md:grid-cols-2">{organizations.map((organization) => <article key={organization.id} className="interactive-card rounded-2xl border border-[#17231f]/10 bg-white p-6 shadow-sm"><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#edf3e9] text-[#426c52]"><Building2 className="h-5 w-5" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{organization.name}</h2><span className="rounded-full border border-slate-300 px-2.5 py-1 text-xs font-semibold capitalize">{organization.status}</span></div><p className="mt-2 line-clamp-3 text-sm leading-6 text-[#52615a]">{organization.description || 'No description provided.'}</p></div></div><Link href={`/organizations/${organization.id}`} className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#173b31]/20 px-3 text-sm font-semibold text-[#315e45] hover:bg-[#f1f5ed]">Open organization <ArrowRight className="h-4 w-4" /></Link></article>)}</div>}
    </section>
    <p className="text-center text-xs text-[#52615a]">Election counts and turnout will appear when verifiable, live election data is available. We do not display fabricated statistics.</p>
  </div></LayoutWrapper>
}
