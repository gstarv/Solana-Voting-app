'use client'

import Link from 'next/link'
import { ArrowLeft, CheckCircle2, LockKeyhole, ShieldCheck, Users } from 'lucide-react'

export default function BallotPrivacyPage() {
  return (
    <main className="min-h-screen bg-[#f7f8f4] px-4 py-10 text-[#17231f] sm:px-6">
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#315e45] hover:underline"><ArrowLeft class="h-4 w-4" /> Back to home</Link>
        <header className="mt-7 rounded-[1.75rem] bg-[#173b31] p-6 text-white sm:p-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#e2f79b]"><LockKeyhole className="h-3.5 w-3.5" /> Ballot privacy</span>
          <h1 class="mt-5 text-3xl font-semibold tracking-tight sm:text-5xl">Secret ballots. Verified voters.</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#e0e9e3] sm:text-base">The production model separates eligibility verification from the ballot. The voter receives a privacy-preserving credential, and the chain records an anonymous uniqueness value—not an identity or candidate choice.</p>
        </header>
        <section className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            { icon: Users, title: 'Eligibility verified', text: 'Organizations verify who is eligible outside the ballot data.' },
            { icon: LockKeyhole, title: 'Choice kept private', text: 'The on-chain receipt does not contain a wallet-to-candidate link.' },
            { icon: ShieldCheck, title: 'Double-voting prevented', text: 'A one-time nullifier prevents reuse without revealing identity.' },
          ].map(({ icon: Icon, title, text }) => <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#edf3e9] text-[#426c52]"><Icon class="h-5 w-5" /></span><h2 class="mt-4 font-semibold">{title}</h2><p className="mt-2 text-sm leading-6 text-[#52615a]">{text}</p></article>)}
        </section>
        <section role="status" className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950"><CheckCircle2 class="mt-0.5 h-5 w-5 shrink-0" /><div><h2 class="font-semibold">Current launch status: disabled</h2><p class="mt-1 text-sm leading-6">Live voting is not enabled until eligibility credentials, zero-knowledge proofs, a tallied encrypted result, and independent security review are complete.</p></div></section>
      </div>
    </main>
  )
}
