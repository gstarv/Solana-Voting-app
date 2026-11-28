'use client'

import Link from 'next/link'
import { FormEvent, useCallback, useEffect, useState } from 'react'

type Organization = {
  id: string
  name: string
  slug: string
  description: string
  website_url: string | null
  contact_email: string
  status: 'pending' | 'approved' | 'rejected'
  review_note: string
  created_at: string
  created_by: string
}

const statusStyles: Record<Organization['status'], string> = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-rose-100 text-rose-800',
}

export default function OrganizationsPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const loadOrganizations = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/organizations', { cache: 'no-store' })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Could not load organization applications.')
      setOrganizations(result.organizations ?? [])
      setIsPlatformAdmin(Boolean(result.isPlatformAdmin))
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load organization applications.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadOrganizations() }, [loadOrganizations])

  async function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setMessage('')
    const form = new FormData(event.currentTarget)
    try {
      const response = await fetch('/api/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          description: form.get('description'),
          contactEmail: form.get('contactEmail'),
          websiteUrl: form.get('websiteUrl'),
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Could not submit your application.')
      event.currentTarget.reset()
      setMessage('Application submitted. You’ll be notified after a platform administrator reviews it.')
      await loadOrganizations()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not submit your application.')
    } finally {
      setSubmitting(false)
    }
  }

  async function reviewApplication(id: string, status: 'approved' | 'rejected') {
    setError('')
    setMessage('')
    const response = await fetch(`/api/organizations/${id}/review`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    const result = await response.json()
    if (!response.ok) {
      setError(result.error || 'Could not review this application.')
      return
    }
    setMessage(`Application ${status}.`)
    await loadOrganizations()
  }

  const hasPendingApplication = organizations.some((organization) => organization.status === 'pending' && !isPlatformAdmin)

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/dashboard" className="text-sm font-medium text-indigo-700 hover:underline">← Dashboard</Link>
            <h1 className="mt-3 text-3xl font-bold tracking-tight">Organizations</h1>
            <p className="mt-2 max-w-2xl text-slate-600">Apply to manage elections for your institution. Every organization is reviewed before election management is enabled.</p>
          </div>
        </header>

        {message && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">{message}</p>}
        {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-800">{error} {error.includes('Sign in') && <Link className="font-semibold underline" href="/auth">Sign in</Link>}</p>}

        {!isPlatformAdmin && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-semibold">Apply for an organization</h2>
            <p className="mt-1 text-sm text-slate-600">After approval, you’ll become its owner and can invite election managers.</p>
            {hasPendingApplication ? (
              <p className="mt-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">You already have an application awaiting review. You can submit another after it is reviewed.</p>
            ) : (
              <form className="mt-6 grid gap-5 sm:grid-cols-2" onSubmit={submitApplication}>
                <label className="grid gap-2 text-sm font-medium">Organization name
                  <input name="name" required minLength={2} maxLength={120} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Example University" />
                </label>
                <label className="grid gap-2 text-sm font-medium">Contact email
                  <input name="contactEmail" type="email" required maxLength={254} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="elections@example.edu" />
                </label>
                <label className="grid gap-2 text-sm font-medium sm:col-span-2">Website (optional)
                  <input name="websiteUrl" type="url" maxLength={2048} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="https://example.edu" />
                </label>
                <label className="grid gap-2 text-sm font-medium sm:col-span-2">About the organization (optional)
                  <textarea name="description" rows={4} maxLength={2000} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Tell us about your institution and how you plan to use elections." />
                </label>
                <div className="sm:col-span-2">
                  <button disabled={submitting} className="rounded-lg bg-indigo-700 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60">
                    {submitting ? 'Submitting…' : 'Submit for review'}
                  </button>
                </div>
              </form>
            )}
          </section>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">{isPlatformAdmin ? 'Applications for review' : 'Your organizations'}</h2>
              <p className="mt-1 text-sm text-slate-600">{isPlatformAdmin ? 'Review pending applications. Approval grants the applicant owner access.' : 'Track application decisions and access to organizations.'}</p>
            </div>
            <button type="button" onClick={() => void loadOrganizations()} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50">Refresh</button>
          </div>
          {loading ? <p className="py-8 text-sm text-slate-500">Loading organizations…</p> : organizations.length === 0 ? (
            <p className="py-8 text-sm text-slate-500">No organizations to show yet.</p>
          ) : (
            <ul className="mt-5 divide-y divide-slate-100">
              {organizations.map((organization) => (
                <li key={organization.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-semibold">{organization.name}</h3>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyles[organization.status]}`}>{organization.status}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{organization.description || 'No description provided.'}</p>
                    <p className="mt-2 text-xs text-slate-500">{organization.contact_email}{organization.website_url ? ` · ${organization.website_url}` : ''} · Applied {new Date(organization.created_at).toLocaleDateString()}</p>
                    {organization.review_note && <p className="mt-2 text-sm text-slate-700">Review note: {organization.review_note}</p>}
                    {organization.status === 'approved' && <p className="mt-2 text-sm font-medium text-emerald-700">Owner membership is active.</p>}
                  </div>
                  {isPlatformAdmin && organization.status === 'pending' && (
                    <div className="flex shrink-0 gap-2">
                      <button onClick={() => void reviewApplication(organization.id, 'approved')} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800">Approve</button>
                      <button onClick={() => void reviewApplication(organization.id, 'rejected')} className="rounded-lg border border-rose-300 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50">Reject</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}
