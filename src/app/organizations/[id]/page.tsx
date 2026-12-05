'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { AlertCircle, ArrowLeft, ArrowRight, CalendarClock, LockKeyhole, Plus, RefreshCw, ShieldCheck, Users } from 'lucide-react'
import { OrganizationPageSkeleton } from '@/app/components/shared/skeleton'

type Organization = { id: string; name: string; slug: string; description: string; website_url: string | null; contact_email: string; status: string; created_at: string }
type Election = { id: string; title: string; description: string; status: string; starts_at: string | null; ends_at: string | null; created_at: string }
const inputClass = 'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#315e45] focus:ring-2 focus:ring-[#315e45]/20'

export default function OrganizationDashboardPage() {
  const { id } = useParams<{ id: string }>()
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [role, setRole] = useState('')
  const [elections, setElections] = useState<Election[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [retry, setRetry] = useState(0)

  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true)
    setError('')
    try {
      const [organizationResponse, electionResponse] = await Promise.all([
        fetch(`/api/organizations/${id}`, { cache: 'no-store', signal }),
        fetch(`/api/elections?organizationId=${encodeURIComponent(id)}`, { cache: 'no-store', signal }),
      ])
      const [organizationPayload, electionPayload] = await Promise.all([organizationResponse.json(), electionResponse.json()])
      if (!organizationResponse.ok) throw new Error(organizationPayload.error || 'Could not load organization.')
      if (!electionResponse.ok) throw new Error(electionPayload.error || 'Could not load organization elections.')
      setOrganization(organizationPayload.organization)
      setRole(organizationPayload.membership.role)
      setElections(Array.isArray(electionPayload.elections) ? electionPayload.elections : [])
    } catch (reason) {
      if (reason instanceof Error && reason.name === 'AbortError') return
      setError(reason instanceof Error ? reason.message : 'Could not load organization. Check your connection and retry.')
    } finally { if (!signal.aborted) setLoading(false) }
  }, [id])

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load, retry])

  async function createElection(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!organization) return
    setSaving(true); setError(''); setNotice('')
    const form = new FormData(event.currentTarget)
    try {
      const response = await fetch('/api/elections', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ organizationId: organization.id, title: form.get('title'), description: form.get('description'), startsAt: form.get('startsAt'), endsAt: form.get('endsAt') }) })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Could not create election.')
      event.currentTarget.reset()
      setNotice('Draft created. Add candidates and review the election details. Publishing and voting remain disabled until privacy controls are audited.')
      setRetry((count) => count + 1)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not create election.') }
    finally { setSaving(false) }
  }

  if (loading) return <main className="min-h-screen bg-[#f7f8f4] px-4 py-10 sm:px-6"><div className="mx-auto max-w-5xl"><OrganizationPageSkeleton /></div></main>

  return (
    <main className="min-h-screen bg-[#f7f8f4] px-4 py-8 text-[#17231f] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <Link href="/organizations" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#315e45] hover:underline"><ArrowLeft className="h-4 w-4" /> Organizations</Link>
        {error && <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-rose-950"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0" /><div className="flex-1"><p className="font-semibold">Could not load or save organization data</p><p className="mt-1 text-sm leading-6">{error}</p><button type="button" onClick={() => setRetry((count) => count + 1)} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#173b31] px-3 text-sm font-semibold text-white"><RefreshCw className="h-4 w-4" /> Retry loading</button></div></div>}
        {notice && <p role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">{notice}</p>}
        {!organization ? !error && <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">Organization not found.</div> : <>
          <header className="rounded-[1.75rem] bg-[#173b31] p-6 text-white sm:p-9"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#e2f79b]">Organization workspace · {role.replaceAll('_', ' ')}</p><h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{organization.name}</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-[#e0e9e3]">{organization.description || 'Manage your organization profile and prepare election drafts.'}</p></div><span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold capitalize">{organization.status}</span></div><div className="mt-6 grid gap-3 text-sm sm:grid-cols-2"><p><span className="text-[#b8c9bd]">Contact</span><br />{organization.contact_email}</p><p><span className="text-[#b8c9bd]">Website</span><br />{organization.website_url ? <a href={organization.website_url} target="_blank" rel="noreferrer" className="underline">{organization.website_url}</a> : 'Not provided'}</p></div></header>

          {organization.status !== 'approved' && <div role="status" className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950"><h2 className="font-semibold">Election creation is unavailable</h2><p className="mt-1 text-sm leading-6">This organization must be approved before its members can create election drafts.</p></div>}

          {organization.status === 'approved' && ['owner', 'admin', 'election_manager'].includes(role) && <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#edf3e9] text-[#426c52]"><Plus className="h-5 w-5" /></span><div><h2 className="text-xl font-semibold">Create an election draft</h2><p className="mt-1 text-sm leading-6 text-[#52615a]">Drafts are private to authorized organization members. Publishing and accepting ballots are intentionally disabled.</p></div></div><form onSubmit={createElection} className="mt-6 grid gap-4 sm:grid-cols-2"><label className="grid gap-2 text-sm font-medium sm:col-span-2">Election title<input name="title" required minLength={3} maxLength={160} className={inputClass} placeholder="e.g. Student Council Election" /></label><label className="grid gap-2 text-sm font-medium sm:col-span-2">Description<textarea name="description" maxLength={5000} rows={3} className={inputClass} placeholder="Purpose and scope of this election" /></label><label className="grid gap-2 text-sm font-medium">Opens at (optional)<input name="startsAt" type="datetime-local" className={inputClass} /></label><label className="grid gap-2 text-sm font-medium">Closes at (optional)<input name="endsAt" type="datetime-local" className={inputClass} /></label><div className="sm:col-span-2"><button disabled={saving} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#173b31] px-5 text-sm font-semibold text-white hover:bg-[#215b47] disabled:opacity-60">{saving ? 'Creating draft…' : 'Create draft'} <ArrowRight className="h-4 w-4" /></button></div></form></section>}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="flex items-center justify-between gap-4"><div><h2 className="text-xl font-semibold">Election workspace</h2><p className="mt-1 text-sm text-[#52615a]">Real records for this organization; no sample elections or turnout figures.</p></div><span className="inline-flex items-center gap-2 rounded-full bg-[#edf3e9] px-3 py-1.5 text-xs font-semibold text-[#315e45]"><Users className="h-4 w-4" />{elections.length} {elections.length === 1 ? 'election' : 'elections'}</span></div>{elections.length === 0 ? <div className="mt-5 rounded-xl border border-dashed border-slate-300 px-5 py-10 text-center"><CalendarClock className="mx-auto h-7 w-7 text-[#52615a]" /><h3 className="mt-3 font-semibold">No election drafts yet</h3><p className="mt-1 text-sm text-[#52615a]">Create a draft above when your organization is ready.</p></div> : <ul className="mt-5 divide-y divide-slate-100">{elections.map((election) => <li key={election.id} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{election.title}</h3><span className="rounded-full border border-slate-300 px-2.5 py-1 text-xs font-semibold capitalize">{election.status}</span></div><p className="mt-1 text-sm text-[#52615a]">{election.description || 'No description provided.'}</p><p className="mt-2 text-xs text-[#52615a]">{election.starts_at ? new Date(election.starts_at).toLocaleString() : 'Start date not set'}{election.ends_at ? ` · Ends ${new Date(election.ends_at).toLocaleString()}` : ''}</p></div><Link href={`/elections/${election.id}`} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-[#173b31]/20 px-3 text-sm font-semibold text-[#315e45] hover:bg-[#f1f5ed]">Manage draft <ArrowRight className="h-4 w-4" /></Link></li>)}</ul>}</section>
          <Link href="/ballot-privacy" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#315e45] hover:underline"><ShieldCheck className="h-4 w-4" /> Review ballot privacy and launch status</Link>
        </>}
      </div>
    </main>
  )
}
