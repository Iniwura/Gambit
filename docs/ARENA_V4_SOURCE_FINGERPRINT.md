# Arena V4 source fingerprint and deployment note

**Status:** deployed research contract; not production-approved.

- Contract: ArenaV4ConfidentialActivationResearch
- Chain: Ethereum Sepolia (11155111)
- Address: 0x5F9e0030233370a913780EC9CCb58183C4672c13
- Deployment transaction: 0xc8725e44231395e0cf19e15300f5c1f6a8792867d3dc12204cb7fd2ddd86b4bb
- Pinned runtime hash: 0x6f58a369687239e1398f8f5d943825b59a1c47326fd450171ec78e150408544d
- Exact source commit: a3a1df073a6881c8a08e74954b601b863f2b4969
- Source SHA-1 checked by tests/arena-v4-static-hcu.test.mjs: a2d8f8a902d5df2bd16c0cb233b09124cd70fede
- Controlled live research match: [fhe/deployments/sepolia-arena-v4-live-validation.json](../fhe/deployments/sepolia-arena-v4-live-validation.json)

## Why the Solidity source must remain byte-for-byte unchanged

Solidity compiler metadata incorporates source-file content. A comment-only edit changes the metadata hash embedded in compiled bytecode, which changes the runtime fingerprint even if executable statements are untouched. A recent continuation briefly changed only the source header; the static source-lock test and a separate runtime-verification fixture correctly failed. The exact deployed source was restored from the manifest's original source commit, and the pinned source/runtime checks remain strict.

The Solidity file's original header contains a pre-deployment research label. That wording is historical and intentionally retained to preserve the deployed source fingerprint. The deployment manifest and live-validation evidence linked above are the current deployment records.

**Do not edit this Solidity file, including comments, and do not update its expected source hash/runtime hash to silence a test.** Any intentional contract change requires a new source/version, full security and HCU review, fresh explicit deployment approval, a new deployment, and independently verified receipt/runtime evidence. This note does not authorize any transaction.

