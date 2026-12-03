# Next actions — ordered execution plan

## Active execution directive — 1 December 2026 (supersedes earlier sequencing)

Product development is the immediate priority. Codex is the primary local engineering executor. The owner has confirmed two browser wallets; the prior CLI-only assumption is superseded. Do not configure or export credentials. The failed CLI preflight is historical evidence, not a blocker to product work. Hardhat 2 configuration variables are not an encrypted vault.

Preserve the verified candidate at `9fa9cfe8a13805db123400c18d6312f92304b412` (quality run [46454544316](https://github.com/Iniwura/Gambit/actions/runs/46454544316), 4/4 jobs passed). Local application startup was reported at localhost:5173 with both signing flags disabled. Arena V4 Match #1 and existing BLACKSITE research evidence must not be replayed or relabeled.

### Continuous implementation priorities

1. Build a cohesive player-facing ARENA flow around existing V4 controls: create/join, invitations, encrypted planning, wait/recovery, authenticated aggregate outcomes and rematch. Eliminate misleading legacy/local labels. Preserve all authorization, review, fee, journal and independent receipt checks.
2. Integrate the pinned neutral BLACKSITE mission flow into a coherent playable mission experience, keeping local training distinct. Improve challenge and feedback without revealing protected values.
3. Extend COMMANDER and shared progression using independently verified canonical Arena V4 and BLACKSITE events; keep local/unranked rewards separate. Make derivation idempotent and reject unverified, duplicate, incomplete or ineligible records. Do not claim ranking or verified rewards beyond approved evidence.
4. Polish all four pillars, including TRAINING, responsive controls, mobile readability, original art, combat presentation, motion, accessibility and audio. Recover R36 assets only if provenance and licensing can be established; otherwise use original or appropriately licensed replacements. Never animate inferred secret lane outcomes as facts.
5. Add focused regression tests while implementing; run full quality checks at meaningful integration checkpoints, not after every trivial edit. Record changes and evidence in STATUS.md and BUILD_LOG.md. Preserve divergent local work, draft PR #5 and pinned deployed bytecode; no forced pushes, main merge or new deployment without review.

### Consolidated final acceptance

Continue independent product work even if owner input is unavailable. Bundle genuine browser-wallet D1/D2 and any necessary BLACKSITE live acceptance into one coordinated session once the integrated candidate is ready. Individual transaction/permit review and owner approval remain mandatory. Keep signing flags disabled by default, never request keys or recovery phrases, never replay Match #1 or a pending transaction. Human playtests, live FHE performance measurements, asset provenance, independent security review and final submission evidence remain explicit open gates. No release or competition readiness claim until supported.

The master product scope and production charter remain authoritative. This directive changes execution order, not release criteria. Do not stop after planning, auditing, or a single small patch; implement the highest-value unblocked work, verify it, and continue to the next milestone.

## Historical execution notes (superseded where inconsistent with the directive above)

## Current continuation — CLI-only wallet acceptance

The challenger and defender are available only through the local Hardhat CLI. Do not attempt browser wallet acceptance by exporting/importing secrets. The old `play-arena-v4-sepolia.ts` is a one-off Match #1 harness with a single global approval token for 21 transactions; do not rerun it.

- Read-only preflight added: `fhe/scripts/check-arena-v4-cli-wallets.ts`.
- Command: `cd fhe && npm run check:arena:v4:cli`.
- It checks Sepolia, pinned runtime, signer order/addresses/balances and Match #1 terminal state. It performs zero signatures, transactions or private decryptions.
- Await the sanitized local output. Then implement a fresh-match CLI runner with individual approval before every transaction and separately reviewed D1 permit ceremonies for each account.
- Full safety protocol: [CLI_WALLET_ACCEPTANCE.md](CLI_WALLET_ACCEPTANCE.md).


## Latest checkpoint — 30 November 2026 (supersedes the historical snapshot below)

- Exact tested branch HEAD: `555c5c6b09eb37d42e50ad8d0572a68f6371afa6`.
- Full quality run [46445903654](https://github.com/Iniwura/Gambit/actions/runs/46445903654) completed **4/4 jobs successfully**: FHEVM compile/mock checks, Phaser typecheck/build, deterministic rules, and desktop/mobile Chromium acceptance.
- Browser evidence: [gambit-browser-evidence](https://github.com/Iniwura/Gambit/actions/runs/46445903654/artifacts/15392221953); static build: [gambit-static-game-preview](https://github.com/Iniwura/Gambit/actions/runs/46445903654/artifacts/15391832520).
- The browser run used synthetic wallet fixtures for review-before-dispatch and made zero real transactions. It verifies default private activation fail-closed behavior and V4 preparation/account-change handling; it does not complete owner-controlled D1 or D2.
- Draft PR #5 remains open and unmerged. No deployment, signature or chain write was performed by this continuation.
- The documented Arena V4 Match #1 is terminal. Do not reuse it. A fresh match is required for D1, and D2 needs two distinct owner-controlled Sepolia accounts.
- Next: create one fresh match with an explicitly reviewed transaction; before either player seals, each owner completes the contract-scoped one-day D1 permit ceremony; then complete the five-round match with separate approval for every transaction.
- Full evidence and safety details: [ACCEPTANCE_CHECKPOINT_2026-11-30.md](ACCEPTANCE_CHECKPOINT_2026-11-30.md).

## Historical checkpoint (superseded; retained for audit trail)

## Current checkpoint — 30 November 2026

- Latest tested code candidate: [`305100d`](https://github.com/Iniwura/Gambit/commit/305100d6bb55f96bd32e16bc00eea44d0dd8cee2), branch `build/verified-first-slice`, draft PR #5. The PR remains open/draft; it has 340 changed files, no submitted reviews or review threads, and the GitHub comparison reports 813 commits ahead of `main`. Do not merge merely because CI is green.
- Full quality run [46419344231](https://github.com/Iniwura/Gambit/actions/runs/46419344231): **4/4 jobs passed** — deterministic **396/396**, FHEVM mock **44/44**, Phaser typecheck/build, desktop/mobile browser gameplay and safety checks.
- Browser evidence artifact: [gambit-browser-evidence](https://github.com/Iniwura/Gambit/actions/runs/46419344231/artifacts/15378857668), SHA-256 `ff774b23339396c5816e2f06617088d28b2010fe459b43b782c63f451d3f58b4`. Nine screenshots reviewed; desktop composition is readable, mobile battlefield is compressed; visual approval remains open.
- Read-only research preflight [46419344680](https://github.com/Iniwura/Gambit/actions/runs/46419344680) passed. GitHub Pages preview [46419334685](https://github.com/Iniwura/Gambit/actions/runs/46419334685) deployed to [https://iniwura.github.io/Gambit/](https://iniwura.github.io/Gambit/).
- Historical Duel #1 recovery [46419334769](https://github.com/Iniwura/Gambit/actions/runs/46419334769) passed **14/14** and agrees through ethPandaOps and Tenderly. Duel #1 is finalized; never replay it. The consumed one-use invitation cannot be reopened.
- Browser coverage includes local five-round Arena on desktop/mobile, training, Blacksite local rehearsal, account/network-change safety, two-provider public debriefs and synthetic review-before-dispatch fixtures. The synthetic wallet fixtures made zero real transactions.
- Static HCU inventories completed, but live Sepolia HCU and sequential depth remain **NOT MEASURED**. Do not infer HCU from EVM gas or mock tests.
- No owner-controlled D1/D2 wallet acceptance, new Arena V4 match, permit signature, private decryption or chain write was performed. Stage 1 remains OPEN and competition readiness remains NO-GO.
- R36 asset provenance remains BLOCKED: the design branch tracks eight SVG review assets, but the referenced source ZIP/standalone bytes are not retrievable from the repository or accessible Library search. No model/texture/audio/font license audit can be completed without those exact bytes.

## Execution order — do not skip gates

1. **Preserve the tested candidate.** Keep PR #5 draft while reviewing the 340-file diff and the large branch history. No merge, redeployment, or source-fingerprint change without a separate review and approval.
2. **Recover R36 source material.** Obtain the exact source ZIP and standalone build matching the hashes in `docs/R36_DISCLOSURE_UX_AND_REVIEW.md`. Inventory every model, texture, font, sound, animation and license; compare the result to the engineering branch. Keep R36 separate until this audit passes.
3. **Complete owner-controlled D1.** The owner runs the one-day contract-scoped Zama permit ceremony from `docs/STAGE_1_PLAYER_ACCEPTANCE_PROTOCOL.md` using their own active-match participant wallet. Verify exact signer, Sepolia chain, verifier, contract scope and one-day duration. Reject mismatches. It is a typed-data signature, not a transaction. Never ask for or handle private keys, seed phrases, opponent handles or decrypted values.
4. **Complete owner-controlled D2.** Use two distinct owner-controlled Sepolia accounts and separate browser profiles. Create one fresh Arena V4 match only after the challenger reviews and approves the exact transaction. Each player separately approves their own seal. Complete all five rounds and reconcile every receipt/state through two providers. Stop and reconcile before any retry if a transaction result is uncertain.
5. **Measure real protocol performance.** Measure live HCU and sequential depth separately from EVM gas; record SDK encryption, relayer, wallet prompt, confirmation, KMS and end-to-end elapsed times. Do not use static estimates as live measurements.
6. **Run player acceptance.** Recruit five consented first-time players for the protocol in `docs/STAGE_1_PLAYER_ACCEPTANCE_PROTOCOL.md`; record time to first choice, five comprehension questions, completion, voluntary rematch and Blacksite observations without coaching. Keep all raw records anonymous and honest.
7. **Validate competitive repeatability.** Run at least ten additional independent human matches, test first/second-sealer fairness, adaptive strategies, abandonment and recovery, and publish p50/p95 latency. The existing 27:0 Arena V4 result is not a balance benchmark.
8. **Close release gates.** Complete independent adversarial technical/gameplay review, network/storage privacy inspection, 44px mobile touch-target verification, human visual acceptance, original/licensed art/audio, accessible settings, hosted judge onboarding, three-minute real-person pitch and X thread/article.

## Gate 0: source of truth

- Recheck PR #5, exact branch HEAD, current CI and preview before any code write.
- The latest tested code is `305100d`; subsequent documentation-only commits must not be described as new code validation unless CI reruns.
- Root deterministic tests include `tests/game-architecture-contract.test.mjs`; the separate architecture-contract workflow is skipped for draft PRs, not a substitute for the root suite.
- Keep all historical live matches/mission records read-only. Do not replay, re-open, or create replacement transactions for completed/consumed records.

## Gate 1: functional Stage 1

- **Implemented and CI verified:** responsive local five-round Arena, Academy, local Blacksite, Commander public reader, wallet/account/network negative cases, reviewed transaction-intent fixtures, two-provider public readers, canonical receipt recovery and fail-closed timeout/replay tests.
- **Still requires owner/human evidence:** D1 own-spent recovery, D2 real two-wallet five-round match, live HCU, five-player comprehension, ten additional competitive matches, network/storage privacy inspection and independent adversarial review.
- **Not production-integrated:** Arena V4 confidential-activation gameplay, Blacksite mission candidate and Blacksite rewards/ranking. Keep signing disabled by default and reward progression disabled.
- **Not visually approved:** R36 assets, full character/environment art, animation/audio and mobile visual hierarchy. Do not move graphics freeze or merge R36 until provenance and functional acceptance pass.

This is the current continuation point. Preserve the long-term four-pillar scope, but prioritize an exceptional, repeatable, honest Arena. Do not substitute more documentation or a green mock suite for the missing human and live-chain evidence.

## Gate 2: freeze mechanics and UX
Only after Gate 1: freeze rules/state contracts, end-to-end UI and responsive interaction; approve art direction and asset list; define audio/accessibility; establish visual regression baselines.

## Gate 3: premium production
Integrate original character sprites/models and environments; build state-driven animation/VFX; replace provisional controls with polished contextual controls/HUD; add rights-cleared sound/music; profile loading/FPS/input latency/mobile; preserve privacy disclosures.

## Gate 4: submission
Re-check official rules/deadline. Obtain independent security/privacy/gameplay review. Produce real human live demo (~2 minutes) with clear narration and verifiable onchain flow. Prepare README, deployments, receipts, source, tests and honest limitations. Submit only with evidence.

## Stop conditions
Stop at first confirmed blocker: SDK/ABI mismatch, privacy leak, irreconcilable receipt/state, unknown possibly broadcast transaction, P0 gameplay defect, unavailable/unlicensed essential asset archive. Do not replace functional gates with another documentation tweak.
