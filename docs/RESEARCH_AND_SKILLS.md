# GAMBIT — Production Research and Skills

Skill compatibility is registered below. The exact local design-pass application record, mapping each studied skill to changed modules and measured evidence, is [`DESIGN_SKILL_APPLICATION.md`](DESIGN_SKILL_APPLICATION.md). That record distinguishes applied guidance from consulted-only guidance and records the remaining acceptance holds.

## Verified process

A serious game-production pipeline goes pre-production → prototype of core fun → vertical slice including the real art, code, audio, UI and interactions → production → repeated playtests/QA → release candidate. A vertical slice proves that the gameplay can actually be delivered at target quality; a prototype only asks whether the mechanics could work. Among Us was a three-person Unity project initially released with local multiplayer and then improved over time. GAMBIT must use the same disciplined iteration, not mimic its assets.

### Primary sources
- Innersloth official history: https://www.innersloth.com/press-kit-among-us/
- MIT Press — A Playful Production Process: https://mitpress.ublish.com/book/a-playful-production-process-for-game-designers-and-everyone
- Phaser v4.2.1 release list: https://phaser.io/download/phaser4
- Phaser architecture/scenes: https://docs.phaser.io/phaser/concepts/scenes
- Phaser tilemaps and object-layer collisions: https://docs.phaser.io/api-documentation/class/tilemaps-tilemap
- Zama SDK 3.x quick start: https://github.com/zama-ai/sdk/blob/main/docs/gitbook/src/tutorials/quick-start.md\n- Zama official setup: https://docs.zama.org/protocol/solidity-guides/getting-started/setup
- Zama public decryption guide: https://docs.zama.org/protocol/solidity-guides/smart-contract/oracle
- Zama ACL: https://docs.zama.org/protocol/solidity-guides/smart-contract/acl
- Zama competition rules: https://www.zama.org/post/zama-developer-program-mainnet-season-5-confidential-gaming

## Skills discovered and evaluated

### OpenAI public Game Studio skill pack — Recommended for Codex
https://github.com/openai/plugins/tree/main/plugins/game-studio/skills

Specialized guidance:
- `game-studio`: routes game requests, game fantasy and implementation workflow.
- `web-game-foundations`: simulation/render boundaries, inputs, assets, performance.
- `phaser-2d-game`: Phaser + TS + Vite, thin scenes, external deterministic state, DOM HUD.
- `sprite-pipeline`: consistent original characters/animations and sprite atlases.
- `game-ui-frontend`: low-chrome HUD and readable decisions.
- `game-playtest`: real browser QA and visual/playability review.

These are public source references. Do NOT claim the plugin or skills have been installed on a user's machine or ChatGPT unless confirmed.

### Available to this chat
- Installed Vercel skill: `verification`, for true browser → API → data → UI evidence and stop on broken boundaries.
- Installed Vercel skill: `deployments-cicd`, for preview, builds, CI evidence and rollout.
- No installed specialist game-development skill was available in the currently connected skill catalog at the time of this research.

### Other public options (review before installing)
- https://www.skills.sh/github/awesome-copilot/game-engine
- https://github.com/kessriga/game-studio/blob/main/skills/vertical-slice/SKILL.md

Do not install arbitrary code or copy unverified third-party skill directives into a credential-bearing environment. Use official docs as the technical source of truth.

## GAMBIT recommended working disciplines
- **Producer**: game scope, milestone gates, risk board, candid no-go decisions.
- **Systems/gameplay designer**: explicit rules, balance simulation, onboarding, playtests.
- **Phaser developer**: scene, input, sprite animation, map/collision, responsive HUD, profiling.
- **Smart contract / FHE engineer**: encrypted computation, permissions, signed result verification, adversarial security.
- **QA reviewer**: cross-device, accessibility, negative paths, fresh-player testing, evidence.
One person/agent may cover multiple roles, but each role has distinct sign-off evidence.

## Avoid these common mistakes
- Polishing mockups ahead of a runnable game loop.
- Claiming graphics, tests or FHE work based on code that has not run.
- Allowing the Phaser scene to choose the winner.
- Building six decorative sprites without three meaningful tactical roles.
- Treating a generated map as a walkable collision-checked level.
- Mistaking test counts for balance, fun or security assurance.
- Submitting a rehearsed AI-generated video when the competition requires a human pitch.

**Decision principle:** Cut peripheral features before cutting quality of the one complete loop.

## Owner-supplied game development resources — 2026-12-05

All 19 repository landing pages were reviewed for their stated purpose and initially triaged against GAMBIT's existing stack. This is a discovery-level review, not a code audit, license approval, installation, execution, or claim that each tool is accessible in the current environment. Existing references above remain intact.

| Repository | Adoption status | GAMBIT application |
| --- | --- | --- |
| [Donchitos/Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) | High — workflow reference | Specialist studio roles, milestone coordination and independent QA; adapt reviewed practices, not wholesale agent installation. |
| [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | High — skill discovery | Select Phaser/Three.js and QA guidance; inspect each skill and engine-version assumptions before use. |
| [htdt/godogen](https://github.com/htdt/godogen) | Reference only | AI game-development skills and prototyping workflows; do not migrate GAMBIT to a different engine. |
| [WhiteTowerAI/ohmygame](https://github.com/WhiteTowerAI/ohmygame) | Reference only | AI-assisted studio and canvas workflows; external key-based services are not authorized. |
| [majidmanzarpour/threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills) | High — rendering guidance | Use reviewed techniques for rig animation, lighting, shaders, browser performance and visual QA. |
| [ZSeven-W/dsh-game-studio](https://github.com/ZSeven-W/dsh-game-studio) | Reference only | Rapid browser game prototyping and publishing workflow; no automatic publishing. |
| [ahujasid/mcp-for-blender](https://github.com/ahujasid/mcp-for-blender) | High — offline art candidate | Blender scene/mesh/rig editing and asset export; requires separate isolated Blender runtime and reviewed MCP capabilities. |
| [CoplayDev/unity-mcp](https://github.com/CoplayDev/unity-mcp) | Reference only | Unity editor automation concepts; no Unity migration or installation. |
| [hi-godot/godot-ai](https://github.com/hi-godot/godot-ai) | Reference only | Godot editor automation; no Godot migration or installation. |
| [EpicGames/unreal-engine-skills-for-claude-code-plugin](https://github.com/EpicGames/unreal-engine-skills-for-claude-code-plugin) | Reference only | Review relevant production workflows; Unreal-specific tools are not compatible replacements for the existing renderer. |
| [godotengine/godot](https://github.com/godotengine/godot) | Reference only | Alternative game engine; architecture remains Phaser + Three.js. |
| [mrdoob/three.js](https://github.com/mrdoob/three.js) | Primary technical reference | Existing 3D layer: GLTFLoader, sanitized bone names, skeleton cloning, weighted vertices, camera, materials, GPU/resource cleanup; use pinned-version documentation. |
| [phaserjs/phaser](https://github.com/phaserjs/phaser) | Primary technical reference | Existing game scene, input, timing, scaling and render lifecycle; use pinned-version APIs. |
| [dimforge/rapier](https://github.com/dimforge/rapier) | Conditional — visual-only physics | Consider bounded cosmetic debris or collision experiments only if needed; deterministic rules/FHE remain authoritative. |
| [microsoft/TRELLIS.2](https://github.com/microsoft/TRELLIS.2) | Conditional — offline 3D generation | Explore environment prop concepts, not replacement of recovered R34 operators; validate GPU availability, topology, licensing, export and mobile budgets. |
| [arjun988/blender-skills](https://github.com/arjun988/blender-skills) | High — asset workflow | Review rigging, weight painting, UV/material, animation and glTF export skills; preserve source provenance. |
| [patch-gg/pixelfx](https://github.com/patch-gg/pixelfx) | Conditional — VFX reference | Study small procedural effect patterns for sparks, energy and impact; match art direction and verify licenses before reuse. |
| [ACE-Music/ACE-Step-1.5](https://github.com/ACE-Music/ACE-Step-1.5) | Conditional — offline audio | Explore original soundtrack concepts; verify model/output rights, compute, looping, loudness and opt-in controls before adopting. |
| [microsoft/playwright](https://github.com/microsoft/playwright) | Primary technical reference | Existing browser regression suite; expand cross-engine coverage, screenshot evidence, touch layouts and reduced-motion checks where feasible. |

### Application order and controls

1. Close the current R35 six-actor weapon-anchor and full browser regression gate using pinned Three.js, Phaser and Playwright references. Do not relax assertions or infer confidential results from effects.
2. Use selected reviewed Three.js/Phaser and studio skills for measured animation, visual performance, acceptance and QA. Preserve the locked product/architecture scope and functional gates.
3. After applicable functional gates, evaluate Blender MCP and Blender skills in a segregated non-credentialed art workspace; preserve exact original R34 models, provenance and rollback. Any generated 3D, VFX or audio stays experimental until license, quality, accessibility and device performance acceptance.
4. Keep alternative engines/studios as research only. No migrations, arbitrary install scripts, autonomous third-party agent execution, new services, API keys, purchases or publishing without appropriate review/authorization. Never send wallet material, private plans or encrypted payloads to art/agent tools.
5. Before adopting a resource, inspect its exact pinned revision, license (including models/assets), relevant source and installation permissions, dependency risks, hardware requirements and compatibility. Record reproducible outcomes and failures in BUILD_LOG.md. Reference-only registration does not imply runtime integration.

## 2026-12-06 — updated owner tool selection

The flat procedural board is rejected. Follow [REALTIME_3D_ARENA_REPLACEMENT.md](REALTIME_3D_ARENA_REPLACEMENT.md). Three.js geometry, PBR materials, existing Phaser coordination and Playwright are primary. TRELLIS.2, reviewed GLBs and PixelFX are optional only where practical and licensed. **Blender and Blender MCP are excluded from implementation; do not install or run them.** This supersedes the earlier Blender adoption suggestion without deleting the research history. No alternative engine. All applicable skill guidance must map to actual code and measured evidence; preserve the prior skill application record.
