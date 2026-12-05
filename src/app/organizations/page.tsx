'use client'

import Link from 'next/link'
import { FormEvent, useCallback, useEffect, useState } from 'react'
import { AlertCircle, ArrowLeft, Building2, CheckCircle2, ExternalLink, RefreshCw } from 'lucide-react'
import { Skeleton } from '@/app/components/shared/skeleton'

type Organization = { id: string; name: string; slug: string; description: string; website_url: string | null; contact_email: string; status: 'pending' | 'approved' | 'rejected'; review_note: string; created_at: string; role?: string }
const statusStyles: Record<Organization['status'], string> = { pending: 'bg-amber-100 text-amber-900', approved: 'bg-emerald-100 text-emerald-900', rejected: 'bg-rose-100 text-rose-900' }
const inputClass = 'min-h-11 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#315e45] focus:ring-2 focus:ring-[#315e45]/20'

export default function OrganizationsPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [reviewing, setReviewing] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true); setError('')
    try {
      const response = await fetch('/api/organizations', { cache: 'no-store', signal })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Could not load organization applications.')
      setOrganizations(Array.isArray(payload.organizations) ? payload.organizations : [])
      setIsPlatformAdmin(Boolean(payload.isPlatformAdmin))
    } catch (reason) {
      if (reason instanceof Error && reason.name === 'AbortError') return
      setError(reason instanceof Error ? reason.message : 'Could not load organizations. Check your connection and retry.')
    } finally { if (!signal.aborted) setLoading(false) }
  }, [])

  useEffect(() => { const controller = new AbortController(); void load(controller.signal); return () => controller.abort() }, [load, attempt])

  async function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSubmitting(true); setError(''); setMessage('')
    const form = new FormData(event.currentTarget)
    try {
      const response = await fetch('/api/organizations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: form.get('name'), description: form.get('description'), contactEmail: form.get('contactEmail'), websiteUrl: form.get('websiteUrl') }) })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Could not submit application.')
      event.currentTarget.reset(); setMessage('Application submitted. You’ll be notified after a platform administrator reviews it.'); setAttempt((value) => value + 1)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not submit application.') }
    finally { setSubmitting(false) }
  }

  async function reviewApplication(id: string, status: 'approved' | 'rejected') {
    setReviewing(id); setError(''); setMessage('')
    try {
      const response = await fetch(`/api/organizations/${id}/review`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Could not review this application.')
      setMessage(`Application ${status}.`); setAttempt((value) => value + 1)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not review application.') }
    finally { setReviewing(null) }
  }

  const hasPendingApplication = organizations.some((organization) => organization.status === 'pending')
  return <main className="min-h-screen bg-[#f7f8f4] px-4 py-8 text-[#17231f] sm:px-6 lg:px-8"><div className="mx-auto max-w-6xl space-y-6">
    <Link href="/dashboard" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#315e45] hover:underline"><ArrowLeft className="h-4 w-4" /> Dashboard</Link>
    <header className="rounded-[1.75rem] bg-[#173b31] p-6 text-white sm:p-9"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#e2f79b]">Organization access</p><h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Organizations</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-[#e0e9e3]">Apply to manage elections for your institution. Applications are reviewed before election tools become available.</p></header>
    {message && <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950"><CheckCircle2 className="h-5 w-5" />{message}</p>}
    {error && <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-rose-950"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0" /><div><p className="font-semibold">There was a problem</p><p className="mt-1 text-sm">{error}</p><button type="button" onClick={() => setAttempt((value) => value + 1)} className="mt-3 inline-flex min-h-10 items-center gap-2 font-semibold underline"><RefreshCw className="h-4 w-4" /> Retry loading</button></div></div>}
    {!isPlatformAdmin && <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><h2 className="text-xl font-semibold">Apply for an organization</h2><p className="mt-1 text-sm text-[#52615a]">After approval, you’ll become its owner and can prepare election drafts.</p>{hasPendingApplication ? <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">You already have an application awaiting review.</p> : <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submitApplication}><label className="grid gap-2 text-sm font-medium">Organization name<input name="name" required minLength={2} maxLength={120} className={inputClass} placeholder="Example University" /></label><label className="grid gap-2 text-sm font-medium">Contact email<input name="contactEmail" type="email" required maxLength={254} className={inputClass} placeholder="elections@example.edu" /></label><label className="grid gap-2 text-sm font-medium sm:col-span-2">Website (optional)<input name="websiteUrl" type="url" maxLength={2048} className={inputClass} placeholder="https://example.edu" /></label><label className="grid gap-2 text-sm font-medium sm:col-span-2">About the organization<textarea name="description" rows={3} maxLength={2000} className={inputClass} /></label><div className="sm:col-span-2"><button disabled={submitting} className="min-h-11 rounded-xl bg-[#173b31] px-5 text-sm font-semibold text-white hover:bg-[#215b47] disabled:opacity-60">{submitting ? 'Submitting…' : 'Submit application'}</button></div></form>}</section>}
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-semibold">{isPlatformAdmin ? 'Applications for review' : 'Your organizations'}</h2><p className="mt-1 text-sm text-[#52615a]">{isPlatformAdmin ? 'Review applications and grant owner access.' : 'Track decisions and open approved organization workspaces.'}</p></div><button type="button" onClick={() => setAttempt((value) => value + 1)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-medium hover:bg-slate-50"><RefreshCw className="h-4 w-4" /> Refresh</button></div>
      {loading ? <div role="status" aria-label="Loading organizations" className="mt-5 space-y-3"><span className="sr-only">Loading organizations…</span>{[0, 1, 2].map((item) => <div key={item} className="rounded-xl border border-slate-100 p-4"><Skeleton className="h-5 w-1/3" /><Skeleton className="mt-3 h-4 w-4/5" /></div>)}</div> : error && organizations.length === 0 ? null : organizations.length === 0 ? <div className="mt-5 rounded-xl border border-dashed border-slate-300 px-5 py-10 text-center"><Building2 className="mx-auto h-7 w-7 text-[#52615a]" /><h3 className="mt-3 font-semibold">No organizations to show</h3><p className="mt-1 text-sm text-[#52615a]">Submit an application to get started. Approved organizations appear here.</p></div> : <ul className="mt-5 divide-y divide-slate-100">{organizations.map((organization) => <li key={organization.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{organization.name}</h3><span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyles[organization.status]}`}>{organization.status}</span>{organization.role && <span className="text-xs text-[#52615a]">{organization.role.replaceAll('_', ' ')}</span>}</div><p className="mt-2 text-sm leading-6 text-[#52615a]">{organization.description || 'No description provided.'}</p><p className="mt-2 text-xs text-[#52615a]">{organization.contact_email}{organization.website_url ? ` · ${organization.website_url}` : ''} · Applied {new Date(organization.created_at).toLocaleDateString()}</p>{organization.review_note && <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm">Review note: {organization.review_note}</p>}</div><div className="flex shrink-0 flex-wrap gap-2">{organization.status === 'approved' && <Link href={`/organizations/${organization.id}`} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#173b31] px-3 text-sm font-semibold text-white hover:bg-[#215b47]">Open workspace <ExternalLink className="h-4 w-4" /></Link>}{isPlatformAdmin && organization.status === 'pending' && <><button disabled={reviewing === organization.id} onClick={() => void reviewApplication(organization.id, 'approved')} className="min-h-10 rounded-lg bg-emerald-700 px-3 text-sm font-semibold text-white disabled:opacity-60">{reviewing === organization.id ? 'Saving…' : 'Approve'}</button><button disabled={reviewing === organization.id} onClick={() => void reviewApplication(organization.id, 'rejected')} className="min-h-10 rounded-lg border border-rose-300 px-3 text-sm font-semibold text-rose-700 disabled:opacity-60">Reject</button></>}</div></li>)}</ul>}
    </section>
  </div></main>
}
