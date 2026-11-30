# Next actions — ordered execution plan

## Current checkpoint — 30 November 2026

- Latest code candidate: [d777b13](https://github.com/Iniwura/Gambit/commit/d777b1328cdc20002ba1608272814e4aa2f73f90). Current branch head: [8338a06](https://github.com/Iniwura/Gambit/commit/8338a0627617de22a6f21db791fbaf31cfc7695f), documentation-only follow-up. Draft PR #5 remains open.
- Full quality run [46416901459](https://github.com/Iniwura/Gambit/actions/runs/46416901459): deterministic **392/392**, FHE mock **44/44**, TypeScript/production build passed, and read-only deployment checks passed. Desktop/mobile browser job was still running at the time this handoff was updated; do not claim 4/4 until it completes.
- Public deployment preflight [46416901441](https://github.com/Iniwura/Gambit/actions/runs/46416901441) passed. GitHub Pages static preview [46416891613](https://github.com/Iniwura/Gambit/actions/runs/46416891613) deployed. Vercel remains subject to its build-rate-limit restriction.
- Historical SquadGambit Duel #1 recovery [46414216827](https://github.com/Iniwura/Gambit/actions/runs/46414216827) passed 13 focused tests and was independently confirmed through ethPandaOps and Tenderly. Duel #1 is already finalized; do not replay it.
- The current read-only SquadGambit deployment check confirms the pinned runtime and counters through two providers. The one-use Squad #1 invitation is already consumed; the quote script returns ALREADY_CONSUMED and sends no transaction.
- Arena V4 own-spent recovery is implemented behind VITE_GAMBIT_PRIVATE_RECOVERY=true. The one-day Zama permit is contract-scoped, not cryptographically single-handle-scoped; the application requests only the current participant's own handle. SDK 3.8.0 unsigned compatibility probe passed with zero signatures, transactions or private decryptions.
- The Solidity source file for the deployed Arena V4 contract must remain byte-for-byte identical to source commit a3a1df073a6881c8a08e74954b601b863f2b4969; comments affect Solidity metadata and the deployed runtime fingerprint. See [source fingerprint note](../docs/ARENA_V4_SOURCE_FINGERPRINT.md).
- Stage 1 remains OPEN; competition readiness remains NO-GO. No owner wallet permit signature, private decryption, new V4 match or transaction has been performed in this continuation.

## First task for the incoming agent

1. Confirm browser job and screenshots in quality run 46416901459. Inspect desktop, mobile and tablet layouts, especially the mobile Arena Hotseat launcher label, console/network errors, and all negative-path checks. A job-level green status alone is not sufficient.
2. After browser CI passes, perform the owner-controlled D1/D2 acceptance ceremony from docs/STAGE_1_PLAYER_ACCEPTANCE_PROTOCOL.md using two distinct owner-controlled Sepolia wallets and separate browser profiles. No wallet action is authorized by this handoff.
3. For each player, review the exact one-day, contract-scoped Zama permit in the wallet; confirm signer, Sepolia chain, pinned contract and verifier. Reject any mismatch. The permit signature is not a transaction. Never decrypt the opponent's handle or record plaintext.
4. Create a fresh Arena V4 match only after the challenger explicitly reviews and approves the exact transaction. Both players must independently approve their own seal transactions, complete all five rounds, and reconcile every receipt and final state through two providers. Never retry an uncertain write.
5. Run account-change, cancellation, timeout, replay and privacy negative cases. Measure live HCU separately from EVM gas; mock gas is not HCU.
6. Conduct consented novice playtests and independent adversarial technical/gameplay review. Record real evidence; do not substitute synthetic fixtures or the already-completed 27:0 match as a balance benchmark.
7. Keep default signing disabled, BLACKSITE reward progression disabled, and R36 frozen until its asset provenance/licensing and functional gates are approved.

This is the continuation point. Do not restart architecture from scratch, redeploy contracts, replay a completed match/mission, or merge R36 before its assets and licenses are audited.

## Gate 0: re-establish source of truth
- Fetch current branch HEAD, PR #5, open workflow runs and recent failed/superseded jobs.
- Inspect changes since last documented green commit.
- Treat [quality run 46416901459](https://github.com/Iniwura/Gambit/actions/runs/46416901459) as the current full CI run for code candidate d777b13; inspect the browser job and screenshots before marking 4/4. Confirm that branch head 8338a06 contains only documentation updates.
- Confirm visual branch and separately supplied source archive are accessible.
- Verify prior chat claims in GitHub before relying on them.

## Gate 1: finish functional Stage 1
1. Static Arena V4/BLACKSITE ABI, SDK, ACL and privacy boundary review is substantially complete; repeat it on any contract/SDK change. Preserve the deployed V4 source fingerprint.
2. Browser-side Arena V4 private own-spent recovery is implemented behind the opt-in flag with participant ACL and no public plaintext/rival access; complete owner-wallet acceptance.
3. Exercise real wallet UX with owner-controlled wallets, exact review-before-sign, and no automatic transactions. Synthetic-wallet tests are insufficient.
4. Deterministic canonical transaction/reload/replacement/timeout recovery and two-provider consistency tests are implemented; finish owner-controlled real-wallet acceptance.
5. Local five-round gameplay and BLACKSITE rehearsal are implemented; finish the current desktop/tablet/phone browser suite and inspect screenshots/console/network errors.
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
