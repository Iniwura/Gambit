# GAMBIT — CLI-only wallet acceptance path

## Why the path changed

The challenger and defender accounts are controlled through the local Hardhat CLI, not injected browser wallets. Therefore the browser D1/D2 procedure cannot be performed as written. Do not export the mnemonic or private keys, do not paste them into ChatGPT, GitHub, issue comments, CI variables or project files, and do not import them into a browser wallet merely to satisfy the browser test.

The local Hardhat configuration reads the `MNEMONIC` value from Hardhat's encrypted variable store and exposes its derived accounts through `ethers.getSigners()`. The repository's existing Arena V4 live-play script is a historical one-off harness: it is hard-coded to Match #1, expects the old zero-to-one match transition, and authorizes a 21-transaction sequence through one global environment token. **Do not rerun it for the fresh acceptance.** It is not an appropriate per-action human-approval flow.

## Read-only signer preflight added

- Script: `fhe/scripts/check-arena-v4-cli-wallets.ts`
- Command: `cd fhe && npm run check:arena:v4:cli`
- Expected CLI signers, in order:
  - Challenger: `0x7d567Fa1d5fe35737BbF045f47667e13298Ee176`
  - Defender: `0xcC427b61573EEE146fc735159292f06E13bc8B80`
- It verifies Ethereum Sepolia (11155111), the pinned Arena V4 runtime, both signer addresses and balances, and that historical Match #1 is complete with all five rounds finalized.
- It prints the last recorded match ID and the next expected ID.

This preflight is **read-only**. It does not sign, send a transaction, create a permit, decrypt a private value, or display secret wallet material.

## What to do locally

From the repository's `fhe` directory, run:

```bash
npm run check:arena:v4:cli
```

If dependencies are not installed in that directory, run `npm install` there first. Do not run `hardhat vars list`, print the `MNEMONIC`, or paste secrets into this conversation. Share only the preflight's sanitized JSON output or its non-sensitive error label.

## Next implementation gate

After the read-only output is confirmed, implement and review a separate CLI-native acceptance runner for a fresh match. It must:
1. Use the two locally derived signers without exporting their keys.
2. Verify chain, runtime, participant addresses, match counter and independent RPC state before any write.
3. Present the exact action, signer, destination, calldata summary, gas limit and fee ceiling before each individual transaction.
4. Require a separate interactive confirmation for each create, seal, resolve and finalize transaction; never use one blanket approval for 21 writes.
5. Use a separately reviewed, one-day contract-scoped EIP-712 permit for each participant's own-spent recovery; disclose that the Zama permit is contract-scoped, not handle-scoped.
6. Keep private permit storage ephemeral; never log plaintext, private handles, signatures, proofs, keys or mnemonic.
7. Journal transaction hashes before waiting for receipts and reconcile uncertain outcomes through two independent RPC providers before allowing another write.
8. Stop on nonce mismatch, provider disagreement, wrong signer/network/contract, fee ceiling breach, unexpected match state, wallet rejection or timeout.

A CLI-native D1 permit signature is still a real wallet signature. It must be explicitly reviewed and confirmed locally by the account owner. A browser UI test cannot be counted as completed by CLI output, and CLI execution cannot be represented as browser wallet acceptance.

## Acceptance status

- Browser automated CI: separate evidence; does not authorize live writes.
- CLI signer preflight: implemented; awaiting local execution.
- Fresh-match creation: not started.
- CLI D1 for challenger and defender: not started.
- CLI D2 five-round fresh match: not started.
- Production/competition approval: NO-GO pending all remaining gates.
