# GAMBIT — Acceptance checkpoint (30 November 2026)

## Verified engineering state

- Branch: `build/verified-first-slice`
- Tested commit: `555c5c6b09eb37d42e50ad8d0572a68f6371afa6`
- Draft PR: [#5](https://github.com/Iniwura/Gambit/pull/5), still open and unmerged.
- Full quality run: [GitHub Actions #46445903654](https://github.com/Iniwura/Gambit/actions/runs/46445903654) — **4/4 jobs passed**:
  - FHEVM compile and mock checks
  - Phaser TypeScript check and build
  - deterministic rules
  - desktop/mobile Chromium gameplay and safety acceptance
- Browser evidence artifact: [gambit-browser-evidence](https://github.com/Iniwura/Gambit/actions/runs/46445903654/artifacts/15392221953).
- Static preview artifact: [gambit-static-game-preview](https://github.com/Iniwura/Gambit/actions/runs/46445903654/artifacts/15391832520).

## What the browser run proves

The successful browser job exercised desktop and mobile layouts, local five-round play, Arena V4 unsigned preparation, account/network-change invalidation, review-before-dispatch fixtures, and the default private-activation safety gate.

Relevant evidence from the job logs:
- `GAMBIT_PRIVATE_ACTIVATION_DEFAULT_GATE`: unknown activation is blocked; ordinary orders remain available; zero signatures and zero writes, on desktop and mobile.
- `GAMBIT_V4_PREPARATION_BROWSER`: account inspection works; unread match state is blocked; account changes invalidate state; zero signatures and writes, on desktop and mobile.
- Synthetic signed-flow fixtures tested review-before-dispatch. They used synthetic wallet fixtures and sent **zero real transactions**.
- Desktop and mobile local matches completed five rounds without browser errors.

This is automated acceptance only. It is **not** an owner-controlled wallet signature, D1 permit ceremony, real D2 match, human visual approval, or production approval.

## Pinned Arena V4 research deployment

- Network: Ethereum Sepolia, chain ID `11155111`
- Contract: `0x5F9e0030233370a913780EC9CCb58183C4672c13`
- Runtime hash: `0x6f58a369687239e1398f8f5d943825b59a1c47326fd450171ec78e150408544d`
- Deployment record: [source fingerprint](../docs/ARENA_V4_SOURCE_FINGERPRINT.md)
- The documented Match #1 in `fhe/deployments/sepolia-arena-v4-live-validation.json` is complete after five rounds. It must not be replayed or reused for D1.

## Remaining owner-controlled acceptance

### D2 setup — create one fresh match

1. Use two distinct Sepolia accounts that the owner controls, in separate browser profiles/devices. Both need enough Sepolia test ETH for their own explicitly reviewed actions.
2. Use the pinned deployment above. Before any transaction, inspect the selected account, invited defender, exact create-match action, contract address, chain and fee budget.
3. Create one fresh match only after the challenger explicitly approves the exact wallet transaction.
4. Verify its receipt and public state through both configured independent RPC providers. Do not retry an uncertain transaction; reconcile it first.

### D1 — private recovery before either player seals

1. Use the active match created above, before either participant seals their own order.
2. Start a local research build with `VITE_GAMBIT_PRIVATE_RECOVERY=true` and `VITE_GAMBIT_CONFIDENTIAL_WRITES=false`.
3. Each participant independently selects their own wallet, checks the Sepolia account and reads the match state.
4. The wallet must display only an EIP-712 `eth_signTypedData_v4` request. Review the signer, Sepolia chain, Zama decryption verifier, pinned Arena V4 contract and one-day duration.
5. **Important scope limitation:** Zama's V1 permit is contract-scoped for one day, not cryptographically limited to one handle. GAMBIT requests only the participant's own spent-state handle. Reject any mismatch or transaction request.
6. Record only non-sensitive pass/fail metadata. Never record or disclose the decrypted value, handle, signature or private key.

### D2 — finish the five-round match

Only after D1 passes for both participants:
- Enable transaction writes locally with `VITE_GAMBIT_CONFIDENTIAL_WRITES=true`.
- Each participant separately prepares, reviews and approves only their own seal.
- Independently reconcile each receipt and public state through two providers.
- Complete resolve/finalize steps only after their own fresh review and explicit wallet approval.
- Stop immediately on provider disagreement, uncertain transaction outcome, wrong signer/network/contract, or any privacy failure.

## Release status

- Automated engineering quality gate: **PASS**.
- Owner-controlled D1: **NOT YET ACCEPTED**.
- Owner-controlled D2: **NOT YET ACCEPTED**.
- Live HCU/sequential-depth measurement: **NOT MEASURED**.
- Human player and visual acceptance: **OPEN**.
- Production/competition release: **NO-GO** until remaining gates are evidenced.

No merge, deployment, wallet signature, or chain write was performed in this checkpoint.
