'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'

type Organization = {
  id: string
  name: string
  slug: string
  description: string
  website_url: string | null
  contact_email: string
  status: string
  created_at: string
}

export default function OrganizationDashboardPage() {
  const params = useParams<{ id: string }>()
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [role, setRole] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const response = await fetch(`/api/organizations/${params.id}`, { cache: 'no-store' })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || 'Could not load organization.')
        if (!cancelled) {
          setOrganization(result.organization)
          setRole(result.membership.role)
        }
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Could not load organization.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => { cancelled = true }
  }, [params.id])

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <header>
          <Link href="/organizations" className="text-sm font-medium text-indigo-700 hover:underline">← Organizations</Link>
          {loading ? <h1 className="mt-3 text-3xl font-bold">Loading organization…</h1> : organization && (
            <>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-bold tracking-tight">{organization.name}</h1>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold capitalize text-emerald-800">{role.replace('_', ' ')}</span>
              </div>
              <p className="mt-2 text-slate-600">Organization dashboard · Created {new Date(organization.created_at).toLocaleDateString()}</p>
            </>
          )}
        </header>

        {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-800">{error}</p>}
        {organization && (
          <>
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-xl font-semibold">Organization profile</h2>
              <p className="mt-3 whitespace-pre-wrap text-slate-700">{organization.description || 'No organization description has been added.'}</p>
              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Contact</dt><dd className="mt-1">{organization.contact_email}</dd></div>
                <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Website</dt><dd className="mt-1">{organization.website_url ? <a className="text-indigo-700 underline" href={organization.website_url} target="_blank" rel="noreferrer">{organization.website_url}</a> : 'Not provided'}</dd></div>
                <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Organization slug</dt><dd className="mt-1">{organization.slug}</dd></div>
              </dl>
            </section>
            <section className="rounded-2xl border border-indigo-200 bg-indigo-50 p-6 sm:p-8">
              <h2 className="text-xl font-semibold">Election management is the next step</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">Your organization is approved and your membership is active. The current app’s election and voting flows are still demo/static; organization-scoped election creation, voter lists, on-chain deployment, and results are not enabled yet. We’ll connect those before presenting this as a production voting system.</p>
              <Link href="/elections" className="mt-5 inline-flex rounded-lg border border-indigo-300 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-800 hover:bg-indigo-100">View current elections</Link>
            </section>
          </>
        )}
      </div>
    </main>
  )
}
