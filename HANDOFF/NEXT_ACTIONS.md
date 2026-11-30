# Next actions — ordered execution plan

## Current checkpoint — 30 November 2026

- Candidate: [`72463b7`](https://github.com/Iniwura/Gambit/commit/72463b7a4017972b5119aa5fdcb8a7883054581b), draft PR #5.
- Latest quality run: [46406215168](https://github.com/Iniwura/Gambit/actions/runs/46406215168). Deterministic `379/379`, FHE mock `44/44`, Phaser typecheck/build passed; desktop/mobile browser suite was still running when recorded.
- Read-only public preflight: [46406215004](https://github.com/Iniwura/Gambit/actions/runs/46406215004) passed. No contract write, wallet signature, deployment or live HCU measurement.
- Arena V4 own-spent recovery code is implemented behind `VITE_GAMBIT_PRIVATE_RECOVERY=true`; this is not real owner acceptance. The Zama permit is one-day and contract-scoped, while the application asks to decrypt only the current participant's own handle.
- Historical Arena V4 Match #1 is complete. A fresh active match is required for live private recovery and two-player acceptance. Any new match creation or game action requires separate explicit wallet approval.
- Stage 1 remains OPEN; competition readiness remains NO-GO.

## First task for the incoming agent

Finish the acceptance evidence, not cosmetic work:
1. Confirm the latest browser job in quality run 46406215168 and inspect screenshots, console/network errors and every negative-path result. A job-level green status alone is not sufficient.
2. Use two distinct owner-controlled Sepolia wallets and separate browser profiles. If no active Arena V4 match exists, create a fresh one only after the challenger explicitly reviews and approves the exact transaction; verify its receipt/state through both RPC providers.
3. Before either participant seals, perform the private recovery ceremony separately for each owner. Verify exact signer, Sepolia chain, pinned verifier/contract and one-day scope in the wallet; reject any mismatch. The permit signature is not a transaction. Never read the opponent's handle or record plaintext.
4. Have both players independently review and approve their own seal transactions, complete all five rounds, and reconcile every receipt and final state through two providers. Do not replay uncertain writes.
5. Run cancellation/account-change/timeout/privacy negative cases, then conduct consented novice playtests and independent adversarial review. Record real evidence; do not substitute synthetic fixtures.
6. Keep default signing disabled and BLACKSITE reward progression disabled until its own deployment and acceptance gates are met.

This is the continuation point. Do not restart design/architecture from scratch, re-deploy the contracts, replay a completed match/mission, or merge R36 before its assets and licenses are audited.

## Gate 0: re-establish source of truth
- Fetch current branch HEAD, PR #5, open workflow runs and recent failed/superseded jobs.
- Inspect changes since last documented green commit.
- Verify run 45985715085 still corresponds to current artifact; check newer Actions.
- Confirm visual branch and separately supplied source archive are accessible.
- Verify prior chat claims in GitHub before relying on them.

## Gate 1: finish functional Stage 1
1. Audit Arena V4 and BLACKSITE controls against real ABIs and current Zama SDK.
2. Finish browser-side Arena V4 private spent-state recovery with participant ACL and no public plaintext/rival access.
3. Exercise real wallet UX with owner-controlled wallet, exact review-before-sign, no automatic transactions. Synthetic-wallet tests are insufficient.
4. Complete canonical transaction/reload/replacement/timeout recovery and two-provider consistency tests.
5. Complete local five-round gameplay and BLACKSITE rehearsal on desktop/tablet/phone; inspect console/network errors.
6. Conduct novice playtests using docs/STAGE_1_PLAYER_ACCEPTANCE_PROTOCOL.md. Record consented comprehension, time-to-first-choice, completion, confusion and voluntary rematch. Do not coach during measured runs.
7. Review balance with self-play, exploit search and independent players. 27:0 is not a balance benchmark.
8. Complete all four pillars; keep planned systems labelled planned.
9. Close P0/P1 defects, update docs and run full CI on exact candidate commit.
10. Obtain independent adversarial technical/gameplay review.

## Gate 2: freeze mechanics and UX
Only after Gate 1: freeze rules/state contracts, end-to-end UI and responsive interaction; approve art direction and asset list; define audio/accessibility; establish visual regression baselines.

## Gate 3: premium production
Integrate original character sprites/models and environments; build state-driven animation/VFX; replace provisional controls with polished contextual controls/HUD; add rights-cleared sound/music; profile loading/FPS/input latency/mobile; preserve privacy disclosures.

## Gate 4: submission
Re-check official rules/deadline. Obtain independent security/privacy/gameplay review. Produce real human live demo (~2 minutes) with clear narration and verifiable onchain flow. Prepare README, deployments, receipts, source, tests and honest limitations. Submit only with evidence.

## Stop conditions
Stop at first confirmed blocker: SDK/ABI mismatch, privacy leak, irreconcilable receipt/state, unknown possibly broadcast transaction, P0 gameplay defect, unavailable/unlicensed essential asset archive. Do not replace functional gates with another documentation tweak.
