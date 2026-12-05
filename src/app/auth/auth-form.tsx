'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Vote } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export function AuthForm() {
  const router = useRouter()
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      const supabase = createClient()
      const result = mode === 'sign-up'
        ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/auth/callback` } })
        : await supabase.auth.signInWithPassword({ email, password })
      if (result.error) throw result.error
      if (mode === 'sign-up' && !result.data.session) setMessage('Check your email to confirm your account, then return here to sign in.')
      else { router.push('/dashboard'); router.refresh() }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Authentication failed.')
    } finally { setBusy(false) }
  }

  return <main className="grid min-h-screen bg-[#f7f8f4] text-[#17231f] lg:grid-cols-[1fr_.9fr]">
    <section className="relative hidden overflow-hidden bg-[#173b31] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16"><div aria-hidden="true" className="motion-drift absolute -right-24 top-1/4 h-96 w-96 rounded-full border border-white/15" /><div aria-hidden="true" className="absolute -right-10 top-[30%] h-64 w-64 rounded-full border border-white/15" /><Link href="/" className="relative inline-flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#d8f36a] text-[#173b31]"><Vote className="h-5 w-5" /></span><span className="text-lg font-bold">VoteChain<span className="text-[#d8f36a]">.</span></span></Link><div className="relative max-w-lg motion-rise"><p className="text-xs font-bold uppercase tracking-[.2em] text-[#e2f79b]">A better ballot starts here</p><h1 className="mt-5 text-5xl font-semibold leading-[1.05] tracking-[-.05em]">Every voice<br />deserves a <span className="font-serif italic font-normal text-[#e2f79b]">clear choice.</span></h1><p className="mt-6 max-w-md text-base leading-7 text-[#e0e9e3]">Sign in to manage your account and preferences, or explore the voting prototype on Solana Devnet.</p></div><p className="relative text-xs text-[#d4e0d8]">Prototype only · No real elections or funds</p></section>
    <section className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:px-12 xl:px-20"><div className="flex items-center justify-between"><Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-[#46564d] hover:text-[#173b31]"><ArrowLeft className="h-4 w-4" /> Back to home</Link><Link href="/demo" className="text-xs font-semibold text-[#315e45] hover:underline">Explore demo</Link></div><div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12 motion-rise"><div className="mb-8 lg:hidden"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#173b31] text-[#d8f36a]"><Vote className="h-5 w-5" /></span></div><div className="inline-flex w-fit items-center gap-2 rounded-full bg-[#e9eee4] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.13em] text-[#355d42]">Account access</div><h2 className="mt-4 text-3xl font-semibold tracking-[-.04em]">{mode === 'sign-in' ? 'Welcome back' : 'Create your account'}</h2><p className="mt-2 text-sm leading-6 text-[#52615a]">{mode === 'sign-in' ? 'Sign in to manage your profile and organization applications.' : 'Create an account to apply for an organization and manage your preferences.'}</p>
      <form onSubmit={submit} className="mt-8 space-y-5"><div><label htmlFor="email" className="mb-2 block text-xs font-semibold text-[#344a3c]">Email address</label><input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="min-h-12 w-full rounded-xl border border-[#cbd5ca] bg-white px-4 text-sm text-[#17231f] outline-none transition placeholder:text-[#68756d] focus:border-[#47745a] focus:ring-4 focus:ring-[#47745a]/15" placeholder="you@example.com" /></div><div><label htmlFor="password" className="mb-2 block text-xs font-semibold text-[#344a3c]">Password</label><div className="relative"><input id="password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} className="min-h-12 w-full rounded-xl border border-[#cbd5ca] bg-white px-4 pr-12 text-sm text-[#17231f] outline-none transition placeholder:text-[#68756d] focus:border-[#47745a] focus:ring-4 focus:ring-[#47745a]/15" placeholder={mode === 'sign-up' ? 'At least 6 characters' : 'Enter your password'} /><button type="button" onClick={() => setShowPassword((show) => !show)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-2 text-[#52615a] hover:text-[#173b31]" aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></div><button disabled={busy} className="interactive-link inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#173b31] px-4 text-sm font-semibold text-white hover:bg-[#215b47] disabled:cursor-not-allowed disabled:opacity-60">{busy ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account'}{!busy && <ArrowRight className="h-4 w-4" />}</button></form>
      {message && <p role="status" aria-live="polite" className="mt-5 rounded-xl border border-[#cbd5ca] bg-white p-4 text-sm leading-6 text-[#344a3c]">{message}</p>}<p className="mt-6 text-center text-sm text-[#46564d]">{mode === 'sign-in' ? 'New to VoteChain?' : 'Already have an account?'} <button type="button" onClick={() => { setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in'); setMessage('') }} className="font-semibold text-[#315e45] hover:underline">{mode === 'sign-in' ? 'Create an account' : 'Sign in instead'}</button></p><p className="mt-8 text-center text-[11px] leading-5 text-[#52615a]">This project is a prototype. Never share your wallet recovery phrase with anyone.</p></div><p className="text-center text-[11px] text-[#52615a]">VoteChain · Solana Devnet prototype</p></section>
  </main>
}
