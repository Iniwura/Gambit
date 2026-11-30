# GAMBIT — Complete project handoff

Repository: https://github.com/Iniwura/Gambit
Engineering branch: build/verified-first-slice
Engineering PR: #5 (draft; re-check current state)
Separate visual candidate: design/arena-visual-track
Chain: Ethereum Sepolia, 11155111
Recorded Zama Season 5 deadline: 2026-12-14; verify current official rules.

## Read in order
1. ../AGENTS.md
2. ../docs/GAMBIT_MASTER_SCOPE.md
3. ../docs/STATUS.md
4. ACCEPTANCE_CHECKPOINT_2026-11-30.md — latest 4/4 CI result and remaining owner-controlled D1/D2 gates
5. CLI_WALLET_ACCEPTANCE.md — safe CLI-only wallet acceptance path
5. ../docs/BUILD_LOG.md
6. ../docs/GAME_ARCHITECTURE_V1.md
7. ../docs/STAGE_1_PLAYER_ACCEPTANCE_PROTOCOL.md
8. CURRENT_STATE.md
9. ARCHITECTURE_AND_GAMEPLAY.md
10. DESIGN_DIRECTION.md
11. ASSETS_AND_PROVENANCE.md
12. AGENTS_AND_TOOLCHAIN.md
13. ENVIRONMENT_AND_SECURITY.md
14. NEXT_ACTIONS.md

This is a context/navigation pack, not a duplicate of the source tree. Source, tests, contracts, evidence manifests and assets remain in their existing paths/branches. Clone the engineering branch; do not use an old ZIP as source of truth.

Never copy wallet secrets, .env, private keys, mnemonics, API tokens or browser profiles into this folder. No transaction, signature, deployment or spending is authorized by this handoff. Keep the visual candidate separate until functional gates and an explicit owner-approved merge decision. Append substantial work to docs/BUILD_LOG.md and preserve honest evidence labels.
