export const BALLOT_PRIVACY_STATUS = {
  model: 'eligible-anonymous-nullifier',
  liveVotingEnabled: false,
  directVoterCandidateReceipts: false,
  requirements: [
    'Server-side eligibility verification',
    'Privacy-preserving eligibility credential',
    'Anonymous zero-knowledge ballot proof',
    'Duplicate-vote nullifier enforcement',
    'Audited Solana voting program',
    'Verifiable encrypted tally and result proof',
  ],
} as const

export function isLiveVotingEnabled() {
  return process.env.NEXT_PUBLIC_LIVE_VOTING_ENABLED === 'true' &&
    process.env.NEXT_PUBLIC_AUDITED_VOTING_PROGRAM_ID !== undefined
}
