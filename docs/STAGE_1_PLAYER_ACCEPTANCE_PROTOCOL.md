# GAMBIT — Stage 1 player acceptance protocol (27 Nov 2026)

Status: READY FOR HUMAN TESTING AFTER LOCAL PREFLIGHT; NOT ACCEPTED.

## A. Preconditions and evidence

- Use the engineering branch, pinned commit from the final clean CI run. Preserve all existing local changes; do not reset the working copy or redeploy contracts.
- Run production typecheck/build and existing deterministic/browser checks. Private permit recovery is a separate opt-in via `VITE_GAMBIT_PRIVATE_RECOVERY=true`; it does not require enabling transaction writes. On-chain transaction testing separately requires `VITE_GAMBIT_CONFIDENTIAL_WRITES=true` and a fresh explicit action approval. The default release remains unsigned.
- Never ask for a private key, mnemonic, decrypted opponent tactic or proof bytes. No financial rewards or ranking. Record actual observations, including failed or incomplete sessions.
- The recorded CLI live matches, synthetic Chromium wallet fixture, and live read-only browser checks are distinct evidence. None establishes actual human fun or a real browser extension's signing UX.

## B. Independent beginner session (wallet-free)

Recruit five independent first-time players, with consent. Record anonymous tester ID, device type and whether they have prior tactics-game experience; no names, addresses or account data. Start on the real game HQ, with no advance coaching. Measure elapsed time from visible HQ to first meaningful order selection. Ask the tester to play the Academy and one full local match; do not substitute a scripted victory. Ask whether they would voluntarily rematch, before suggesting it.

Score each answer correct/incorrect without coaching:
1. Which direct move beats Strike? (Guard.)
2. What does the trigger inspect? (Rival's original opening, not final action.)
3. What does formation change? (The fighter-sector matchup.)
4. What wins the match? (Highest cumulative reactor pressure after five rounds.)
5. Does local practice encrypt orders; do online aggregate scores expose rival plans? (No; no direct disclosure of plans.)

Pass: >=4/5 testers answer all five correctly, >=3/5 voluntarily choose rematch, record individual first-choice latency and number below 30 seconds, report median. Keep raw anonymized observations. Do not invent missing results.

## C. Advanced BLACKSITE difficulty

After the above, open BLACKSITE > Advanced local rehearsal. Let each tester learn the five-glyph/four-attempt objective from the in-game UI. Have them attempt one whole mission, then optionally another. Record actual route sequence, success/lock, heat, score, time to first choice, whether exact/misplaced and BREACH requirement were understood, whether the player felt decisions mattered, and voluntary retry. No secret codes or wallet data. Difficulty is an exploratory result, not a prespecified guaranteed win rate.

## D. Real browser extension acceptance (controlled Sepolia)

Only after automated preflight passes. User must personally control real testnet wallet approval. Before requesting any onchain write, present exact deployment, selected account, action and budget and obtain approval; prior CLI approvals have been consumed. No automatic transactions or retries. Test actual wallet select/authorize/account/network changes, prepare without signing, inspect review, discard, reprepare, then user-approved send if authorized. Verify receipt independently and read new public state. Exercise one real encrypted attempt/order preparation and one real authenticated public proof if the state permits; record actual encryption/proof wait time. Do not claim complete new browser match from a partial run. If own-spent private user decryption is unavailable in browser, state it explicitly; no opponent-spent read and no broad typed-data signing permission.

## E. Raw record template

| Tester | Device | First choice s | Academy finished | Local match result | Q1 | Q2 | Q3 | Q4 | Q5 | Voluntary rematch | BLACKSITE result / heat / score | Retry | Observed friction |
|---|---|---:|---|---|---|---|---|---|---|---|---|---|---|
| T1 | | | | | | | | | | | | | |
| T2 | | | | | | | | | | | | | |
| T3 | | | | | | | | | | | | | |
| T4 | | | | | | | | | | | | | |
| T5 | | | | | | | | | | | | | |

## F. Acceptance decision

Stage 1 cannot be marked complete solely because the code builds or the recorded live contracts are functional. Remaining actual human evidence, full signed browser gameplay, own-spent recovery, player experience/balance, and final integrated regression must be reconciled against the authoritative master scope. No final art or demo promotion until this decision. An unsuccessful player session is valuable evidence, not a reason to hide the result.

## D1. Arena V4 owner-controlled private recovery ceremony (no transaction)

This is a separate acceptance gate from two-wallet match gameplay. The owner must operate the browser and wallet directly. The application never asks for a seed phrase, private key, or raw proof.

1. Start the reviewed engineering build with `VITE_GAMBIT_PRIVATE_RECOVERY=true` and leave `VITE_GAMBIT_CONFIDENTIAL_WRITES` unset/false. Confirm the app identifies Ethereum Sepolia (11155111).
2. Select an owner-controlled test wallet that is a participant in an active, nonterminal Arena V4 match. Read the match through both configured RPC providers; verify the pinned Arena V4 address/runtime, match ID, participant seat and current round. Historical Match #1 is complete and cannot be used for this active-round ceremony. If no active match exists, first create a fresh match using D2 with a separate approved createMatch transaction, then return here before either player seals.
3. Choose the Arena seal action and select **Recover my GAMBIT availability**. Before the wallet opens, inspect the app consent summary: exact wallet account, Sepolia chain, EIP-712 primary type, Zama decryption verifier, Arena V4 authorized contract, one-day validity window and the explicit statement that the permit is contract-scoped (not single-handle scoped). The application must request only this participant's own spent-state handle.
4. The wallet must show an EIP-712 typed-data signature request only (`eth_signTypedData_v4`), not a transaction. Verify signer, chain, verifier and contract scope against the app summary. Reject if anything differs. No gas or token transfer is involved.
5. If approved, verify the SDK registers the permit in ephemeral memory and decrypts exactly one own-spent handle. The UI may show only whether this participant's activation is available/spent. Do not record or expose the boolean, handle, signature, public key, or decrypted plaintext in public history, logs, telemetry or localStorage.
6. Repeat negative cases with wallet decline, account/network change, closing the panel, cancellation and timeout. Each must fail closed, clear private state, and issue zero transactions. Reload requires a fresh explicit permit ceremony because storage is ephemeral.
7. Record only non-sensitive acceptance metadata: anonymized tester label, browser/wallet family and version, timestamp, pass/fail, elapsed time, and whether the expected state was rendered (not the private value). If the wallet's typed-data screen is ambiguous, stop and obtain security review before signing.

**Volatility and active-window rule:** Private recovery is accepted only while the match is in `WAITING_FOR_BOTH` or `WAITING_FOR_OPPONENT`, and before the selected participant has sealed their own order. If only the opponent has sealed, the unsealed participant may still recover; after the participant's own seal or transition to resolution/expiry, recovery fails closed. The SDK permit/storage and returned availability value are volatile: reload, panel close, account/network change, cancellation or a submitted transaction clears private state. Repeat recovery when availability becomes unknown before a later seal. This may require another explicit EIP-712 signature; it is not a transaction and never replaces separate transaction approval.


**Permit scope warning:** Zama's V1 user-decryption permit is contract-scoped for one day. It is not cryptographically limited to a single ciphertext. GAMBIT limits its own request to one participant-owned handle, but the permit itself authorizes ACL-entitled values in that contract. This limitation must remain explicit in UX and documentation.

## D2. Real two-wallet Arena acceptance (separate transaction approvals)

1. Use two distinct owner-controlled test accounts in separate browser profiles/devices. Never import or paste either account's secret into GAMBIT. Both must be on Sepolia and have sufficient test ETH for their own explicitly reviewed fees.
2. Challenger creates one new Arena V4 match and invites the defender's public address. The challenger reviews and approves that exact transaction once. Reconcile the receipt through both providers before sharing the match ID.
3. Before either player seals, each participant completes D1 with their own wallet and only their own spent-state handle. Defender then independently selects their own wallet, verifies the invitation/match ID and reads the same canonical state. Each player prepares and seals only their own order. Each wallet reviews its own exact calldata and fee; no automatic retries or signing on behalf of the other player.
4. Complete all five rounds. For every action, record the transaction hash, canonical receipt block, two-provider agreement and observed encryption, wallet-prompt, confirmation and KMS-finalization latency. Do not infer FHE HCU from EVM gas.
5. Verify final aggregate score, match completion and participant addresses from canonical receipts/events and contract state. Confirm neither browser journal nor public history contains plaintext tactics, opponent handles or proof material.
6. If any transaction result is ambiguous, stop new writes and reconcile the reserved nonce/receipt first. Do not replay a create, seal, resolve or finalize action.

A successful permit ceremony does not authorize transaction writes. Each create/seal/resolve/finalize action requires a separate, current user approval.
