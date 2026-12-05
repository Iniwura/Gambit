# GAMBIT — mandatory pre-push design quality gate

Owner directive, 2026-12-05. Applies to every future visual, audio and UI candidate in addition to the locked functional scope in AGENTS.md. **No design change may be pushed until the exact candidate passes the applicable gates in a runnable local workspace.** Missing evidence is HOLD. CI corroborates; it does not replace pre-push testing. Documentation-only checkpoint commits may record unapproved experiments without changing shipped code. No comparative superiority or professional-quality claim without evidence.

## Evidence baseline (not final design acceptance)

- Exact tested source: `50387df5613fb38a363b3cb0e00deb0c793e8974`, draft PR #13. [Quality run 47503781191](https://github.com/Iniwura/Gambit/actions/runs/47503781191): four of four jobs passed. Other workflows skipped; they are not counted as passing. Browser job 145623465005 verified local five-round Arena/Hotseat, desktop/mobile independent squad orders, all six rigs, ordered lane callbacks, actual settled weapon cues, audio request assertions, tablet navigation, local BLACKSITE, Commander Profile, Training, and negative wallet cases. No new live chain evidence.
- [Browser evidence artifact 15926555068](https://github.com/Iniwura/Gambit/actions/runs/47503781191/artifacts/15926555068) and [static preview artifact 15925922292](https://github.com/Iniwura/Gambit/actions/runs/47503781191/artifacts/15925922292) recovered. Screenshots show dark Striker, small silhouettes, weak faction differentiation beyond pads, flat reactor and compressed mobile composition. Captures do not establish active weapon choreography or audible cue quality.
- Direct inspection of the recovered GLBs: AETHER 24,310 triangles / 11 native clips / 5,992,836 bytes; VANGUARD 27,320 / 7 / 6,582,908; RONIN 31,533 / 12 / 7,598,824. Combined 83,163 source triangles, 30 clips, 20,174,568 bytes; six geometry instances 166,326 triangles before render overhead. These are static asset counts, not GPU frame measurements. Renderer is capped at 20fps during resolving and 24fps idle. Hardware performance remains unmeasured.
- Exact GLB SHA-256: AETHER `ed91ecddff69d3de088e475dcf529a5ab410d04b5c61ddb394ed29f482e8ce41`; VANGUARD `b2c198b4dd8569d215ef13d416349ffddf643a5618f9862f897d6b1d08a1401f`; RONIN `c73ba62bb8f6f2398f57085f211f01a4f150ff872e203dec2360ce2285d13cbc`.

## Acceptance criteria (GAMBIT targets, not universal AAA standards)

| Gate | Required evidence |
| --- | --- |
| Functional / security | Exact local candidate typecheck, unit tests, build and relevant full browser suite; contract compile/tests if changed; five rounds and rematch; no page errors, no weakened assertions, no leakage or fabricated chain results. |
| Character / faction | All six bodies and weapons readable without clipping at desktop, tablet and 390x844 mobile; distinct roles and non-color-only faction indicators. Randomized role/team identification target >=90% over >=5 fresh reviewers. |
| Materials / lighting | Preserve authored details and intentional emission; no crushed shadows, washed highlights, plastic uniform shading, or incoherent materials. Evaluate at gameplay scale. |
| Combat / audio | Six exact anchors; exercise each winning role on each faction and negative draw/Guard/Flank cases; capture actual active motion, hand contact, muzzle origin/tracer, blade trajectory, synchronized animation/audio, bounded effects and cleanup. Separate request, actual play, and independent listening evidence; SFX opt-in/out; reduced motion. |
| Environment / UX | Purposeful reactor depth, grounded operators, clear lanes, coherent art; no occluded controls or horizontal overflow; desktop, mobile, 710/768/820 tablet; contrast target WCAG AA, touch target 44 CSS px, keyboard and public/private distinction. |
| Hardware | Identified physical desktop and midrange mobile; normal-motion five-round game and three rematches, median >=60fps desktop / >=30fps mobile, p95 frame time <=25ms / <=40ms, measure 3D cadence separately, draw calls, triangles, resource growth and context losses. Missing device evidence HOLD. |
| Comparative quality | Matched before/after gameplay images/video, two independent reviewers scoring each dimension >=4/5 (not an average hiding failure); use Into the Breach, Tactical Breach Wizards and XCOM 2 as references for tactical legibility, art cohesion, choreography and feedback, not copied assets or scope. Superiority requires blind equivalent-task comparison; not established. |
| Integrity | Preserve original asset hashes, reviewed licenses and rights, locked architecture, gameplay and FHE boundaries. No engine migration, main merge, signing or deployment without appropriate authorization. |

## Skills used and when

Read relevant exact-version guidance before changes. [OpenAI Game Playtest](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/game-playtest/SKILL.md), [Three.js graphics builder](https://github.com/majidmanzarpour/threejs-game-skills/blob/main/skills/threejs-aaa-graphics-builder/SKILL.md), [3D generator guidance](https://github.com/majidmanzarpour/threejs-game-skills/blob/main/skills/threejs-3d-generator/SKILL.md), [debug profiler](https://github.com/majidmanzarpour/threejs-game-skills/blob/main/skills/threejs-debug-profiler/SKILL.md), [Playwright visual comparisons](https://playwright.dev/docs/test-snapshots), [Three.js renderer diagnostics](https://threejs.org/docs/pages/WebGLRenderer.html). See RESEARCH_AND_SKILLS.md for all resources and adoption controls. These are references, not installed executable agents. No arbitrary installation or external key service.

## New source/asset audit and candidate experiments (HOLD; no implementation pushed)

Source: `src/visual/three-character-layer.ts` at the exact tested revision. The camera views from +Z and the two directional lights have default target at origin. Existing key position (-260,640,85) has normalized Z component 0.1221; fill (1120,360,35) has 0.0297. Proposed A-only experiment changes Z to 440 and 420 respectively, yielding 0.5372 and 0.3362. This is an analytic lighting-direction observation, not a rendered improvement or measured brightness.

A second concrete source issue: every cloned MeshStandardMaterial (including physical subclasses) receives faction emissive color and intensity 0.13, regardless of original authored emission. Direct GLB JSON inspection shows seven of fourteen source materials have authored nonzero emissive factors and KHR_materials_emissive_strength:

| Asset | Authored emissive surfaces and strengths |
| --- | --- |
| AETHER | White steel reactor 2.2; smoked glass reactor 2.2; wrist reactor 3.0 |
| VANGUARD | White armor 3.5; sensor 4.0; beam emitter 5.0 |
| RONIN | Wrist reactor 3.0 |

The clone override replaces both color and strength; 0.13 is 2.6–5.9% of those original scalar strengths, before texture/color/tone-mapping effects. Do not describe this as measured pixel luminance. This is a confirmed material fidelity loss in code, not proof of a single root cause for poor silhouettes. RONIN also has highly metallic non-emissive graphite and trim; environment response may need separate profiling.

B-only candidate: preserve cloned authored emission if `material.emissiveMap !== null || material.emissive.r > 0 || material.emissive.g > 0 || material.emissive.b > 0`; apply existing subtle faction tint only to non-emissive materials. Do not mutate shared source materials. Retain faction markers and exact model hashes. Compare baseline, A-only, B-only, A+B independently at fixed state, resolution and camera. This is a hypothesis; reject if role or team readability, highlights, art coherence, animation or performance regress. If authored emission is excessive under current tone mapping, measure and deliberately tune a separately documented candidate instead of silently overriding it. Do not combine with geometry, camera, animation or gameplay changes in the first experiment.

## Reproduction and next action

1. In existing Codex local repository, verify exact code baseline (documentation-only descendants permitted), clean working tree and original model hashes. Prepare local-only candidate(s) and preserve baseline. No visual implementation in the GitHub checkpoint.
2. Run `npm ci && npm run typecheck && npm test && npm run build`; use exact local Vite and full applicable Playwright suite/CI config, plus contract gates if affected. Capture matched normal-motion desktop 1440x900, mobile 390x844 and tablet images/videos for both factions, active cues and rematch cleanup. Measure physical hardware and independent reviews against every gate above.
3. Retain exact candidate diff, measured before/after, failed experiments and acceptance evidence. Only then push any accepted design. Update this register, BUILD_LOG.md and PR #13. Prioritize material fidelity and silhouettes, then camera/faction readability, combat presentation, measured 3D cadence and reactor composition. Do not advance cosmetic changes across an unmet functional/P0 gate.

Current execution blocker: repository clone previously failed DNS; recovered preview was available but local Chromium navigation returned net::ERR_BLOCKED_BY_ADMINISTRATOR. No bypass attempted. No verified fresh candidate rendering, independent reviewer results or physical-device profile. **HOLD design pushes** until the runnable local workspace and evidence are available. Main and live chain remain untouched.
