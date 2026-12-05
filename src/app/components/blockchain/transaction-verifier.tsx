'use client'

import { useState } from 'react'
import { useConnection } from '@solana/wallet-adapter-react'
import { PublicKey } from '@solana/web3.js'
import { AlertCircle, CheckCircle, ExternalLink, Search } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { Button } from '../ui/button'
import { Input } from '../ui/input'

const signaturePattern = /^[1-9A-HJ-NP-Za-km-z]{64,88}$/

type VerificationResult = { kind: 'confirmed' | 'pending' | 'failed' | 'unknown'; message: string }

export function TransactionVerifier() {
  const { connection } = useConnection()
  const [signature, setSignature] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<VerificationResult | null>(null)

  async function verifyTransaction() {
    const candidate = signature.trim()
    setError('')
    setResult(null)
    if (!signaturePattern.test(candidate)) {
      setError('Enter a valid Solana transaction signature.')
      return
    }

    setVerifying(true)
    try {
      // Reject malformed base58 values early. RPC status verifies transaction
      // confirmation only; it does not prove a vote was eligible or correctly counted.
      new PublicKey(candidate)
      const response = await connection.getSignatureStatuses([candidate], { searchTransactionHistory: true })
      const status = response.value[0]
      if (!status) {
        setResult({ kind: 'unknown', message: 'This signature was not found in the configured Solana network. Check the signature and network, then try again.' })
      } else if (status.err) {
        setResult({ kind: 'failed', message: 'The transaction was found, but Solana reports that it failed.' })
      } else if (status.confirmationStatus === 'confirmed' || status.confirmationStatus === 'finalized') {
        setResult({ kind: 'confirmed', message: `Transaction ${status.confirmationStatus}. This confirms chain status only; it does not independently verify voter eligibility or ballot correctness.` })
      } else {
        setResult({ kind: 'pending', message: 'The transaction is visible but is not confirmed yet. Check again shortly.' })
      }
    } catch {
      setError('Could not query the configured Solana RPC. Check your connection and network, then retry.')
    } finally {
      setVerifying(false)
    }
  }

  const cluster = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet'
  const explorerUrl = result && signaturePattern.test(signature.trim())
    ? `https://explorer.solana.com/tx/${encodeURIComponent(signature.trim())}?cluster=${encodeURIComponent(cluster)}`
    : null

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2"><Search className="h-5 w-5" />Verify transaction status</CardTitle><p className="text-sm text-slate-600">Checks the signature against the configured Solana RPC. A confirmed transaction alone does not prove that a vote was eligible or correctly counted.</p></CardHeader>
      <CardContent className="space-y-4">
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(event) => { event.preventDefault(); void verifyTransaction() }}>
          <label htmlFor="transaction-signature" className="sr-only">Solana transaction signature</label>
          <Input id="transaction-signature" autoComplete="off" spellCheck={false} placeholder="Enter Solana transaction signature" value={signature} onChange={(event) => { setSignature(event.target.value); setResult(null); setError('') }} className="min-h-11 font-mono text-sm" />
          <Button type="submit" disabled={!signature.trim() || verifying} className="min-h-11 shrink-0">{verifying ? 'Checking…' : 'Check status'}</Button>
        </form>
        {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</p>}
        {result && <div role="status" aria-live="polite" className={`rounded-xl border p-4 ${result.kind === 'confirmed' ? 'border-emerald-300 bg-emerald-50 text-emerald-950' : result.kind === 'failed' ? 'border-rose-300 bg-rose-50 text-rose-950' : 'border-amber-300 bg-amber-50 text-amber-950'}`}><div className="flex items-start gap-3">{result.kind === 'confirmed' ? <CheckCircle className="mt-0.5 h-5 w-5 shrink-0" /> : <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />}<div><p className="font-semibold capitalize">{result.kind === 'unknown' ? 'Not found' : result.kind}</p><p className="mt-1 text-sm leading-6">{result.message}</p>{explorerUrl && <a href={explorerUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-10 items-center gap-2 font-semibold underline">Open in Solana Explorer <ExternalLink className="h-4 w-4" /></a>}</div></div></div>}
      </CardContent>
    </Card>
  )
}
