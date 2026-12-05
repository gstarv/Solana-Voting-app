'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { AlertCircle, ArrowLeft, LockKeyhole, Plus, RefreshCw, ShieldCheck, UserRound } from 'lucide-react'
import { Skeleton } from '@/app/components/shared/skeleton'

type Candidate = { id: string; name: string; position: string; department: string; manifesto: string; photo_url: string | null; display_order: number }
type Election = { id: string; organization_id: string; title: string; description: string; status: string; starts_at: string | null; ends_at: string | null; voting_model: string; organization: { id: string; name: string; status: string } | null }
const fieldClass = 'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#315e45] focus:ring-2 focus:ring-[#315e45]/20'

export default function ElectionManagementPage() {
  const { id } = useParams<{ id: string }>()
  const [election, setElection] = useState<Election | null>(null)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [canManage, setCanManage] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [attempt, setAttempt] = useState(0)

  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true); setError('')
    try {
      const response = await fetch(`/api/elections/${id}`, { cache: 'no-store', signal })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Could not load election.')
      setElection(payload.election)
      setCandidates(Array.isArray(payload.candidates) ? payload.candidates : [])
      setCanManage(Boolean(payload.canManage))
    } catch (reason) {
      if (reason instanceof Error && reason.name === 'AbortError') return
      setError(reason instanceof Error ? reason.message : 'Could not load election. Retry when connected.')
    } finally { if (!signal.aborted) setLoading(false) }
  }, [id])

  useEffect(() => { const controller = new AbortController(); void load(controller.signal); return () => controller.abort() }, [load, attempt])

  async function addCandidate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(''); setNotice('')
    const form = new FormData(event.currentTarget)
    try {
      const response = await fetch(`/api/elections/${id}/candidates`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: form.get('name'), position: form.get('position'), department: form.get('department'), manifesto: form.get('manifesto'), photoUrl: form.get('photoUrl') }) })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Could not add candidate.')
      event.currentTarget.reset(); setNotice('Candidate added to this draft.'); setAttempt((n) => n + 1)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not add candidate.') }
    finally { setSaving(false) }
  }

  return <main className="min-h-screen bg-[#f7f8f4] px-4 py-8 text-[#17231f] sm:px-6 lg:px-8"><div className="mx-auto max-w-5xl space-y-6"><Link href={election ? `/organizations/${election.organization_id}` : '/organizations'} className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#315e45] hover:underline"><ArrowLeft className="h-4 w-4" /> Organization workspace</Link>
    {loading ? <section role="status" aria-label="Loading election" className="space-y-4"><span className="sr-only">Loading election details…</span><Skeleton className="h-44 w-full rounded-3xl" /><Skeleton className="h-48 w-full rounded-2xl" /></section> : error && !election ? <div role="alert" className="rounded-2xl border border-rose-300 bg-rose-50 p-5 text-rose-950"><p className="font-semibold">Could not load election</p><p className="mt-1 text-sm">{error}</p><button type="button" onClick={() => setAttempt((n) => n + 1)} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#173b31] px-3 text-sm font-semibold text-white"><RefreshCw className="h-4 w-4" /> Retry</button></div> : election && <>
      {error && <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-950">{error}</div>}{notice && <p role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">{notice}</p>}
      <header className="rounded-[1.75rem] bg-[#173b31] p-6 text-white sm:p-9"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#e2f79b]">{election.organization?.name || 'Organization'} · Election draft</p><h1 className="mt-3 text-3xl font-semibold sm:text-4xl">{election.title}</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-[#e0e9e3]">{election.description || 'Add candidates and review schedule and privacy status.'}</p><div className="mt-5 flex flex-wrap gap-3 text-xs"><span className="rounded-full border border-white/25 px-3 py-1.5 capitalize">{election.status}</span><span className="rounded-full border border-white/25 px-3 py-1.5">Privacy model: {election.voting_model.replaceAll('_', ' ')}</span></div></header>
      <div role="status" className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950"><LockKeyhole className="mt-0.5 h-5 w-5 shrink-0" /><div><h2 className="font-semibold">Draft only — not accepting votes</h2><p className="mt-1 text-sm leading-6">Publishing, eligibility issuance, and vote submission are disabled while secret-ballot proofs and the audited voting program are being completed.</p><Link href="/ballot-privacy" className="mt-2 inline-flex min-h-9 items-center gap-2 text-sm font-semibold underline"><ShieldCheck className="h-4 w-4" /> Privacy requirements</Link></div></div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#edf3e9] text-[#426c52]"><UserRound className="h-5 w-5" /></span><div><h2 className="text-xl font-semibold">Candidates</h2><p className="mt-1 text-sm text-[#52615a]">Candidate information is editable only during the draft stage.</p></div></div>{candidates.length === 0 ? <p className="mt-5 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-[#52615a]">No candidates have been added to this draft yet.</p> : <ul className="mt-5 divide-y divide-slate-100">{candidates.map((candidate) => <li key={candidate.id} className="py-4"><div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="font-semibold">{candidate.name}</h3><span className="text-sm font-medium text-[#315e45]">{candidate.position}</span></div>{candidate.department && <p className="mt-1 text-xs text-[#52615a]">{candidate.department}</p>}{candidate.manifesto && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#52615a]">{candidate.manifesto}</p>}</li>)}</ul>}</section>
      {canManage && election.status === 'draft' && election.organization?.status === 'approved' && <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><h2 className="text-xl font-semibold">Add a candidate</h2><form onSubmit={addCandidate} className="mt-5 grid gap-4 sm:grid-cols-2"><label className="grid gap-2 text-sm font-medium">Candidate name<input name="name" required minLength={2} maxLength={120} className={fieldClass} /></label><label className="grid gap-2 text-sm font-medium">Position<input name="position" required minLength={2} maxLength={120} className={fieldClass} placeholder="President" /></label><label className="grid gap-2 text-sm font-medium">Department (optional)<input name="department" maxLength={160} className={fieldClass} /></label><label className="grid gap-2 text-sm font-medium">Photo URL (optional)<input name="photoUrl" type="url" maxLength={2048} className={fieldClass} /></label><label className="grid gap-2 text-sm font-medium sm:col-span-2">Manifesto (optional)<textarea name="manifesto" rows={4} maxLength={5000} className={fieldClass} /></label><div className="sm:col-span-2"><button disabled={saving} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#173b31] px-5 text-sm font-semibold text-white hover:bg-[#215b47] disabled:opacity-60"><Plus className="h-4 w-4" />{saving ? 'Saving…' : 'Add candidate'}</button></div></form></section>}
      {!canManage && <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-[#52615a]">You have read-only access to this election.</p>}
    </>}
  </div></main>
}
