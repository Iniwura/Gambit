# GAMBIT visual acceptance gate

**Status: NOT APPROVED.** These are objective release checks, not a claim that visual quality has been achieved.

## Source of evidence

The browser CI captures real Chromium images after Phaser starts, without an intro overlay:
- `desktop-arena-ready.png` and `mobile-arena-ready.png`
- `desktop-first-impact.png` and `mobile-first-impact.png`
- `desktop-after-first-round.png` and `mobile-after-first-round.png`
- `mobile-command-deck.png`

Download the `gambit-browser-evidence` artifact from the latest green `GAMBIT quality gates` GitHub Actions run. CI checking pixel output or no runtime errors does **not** certify appealing art, sound, animation or polished UX. A human must review actual screenshots and record failures.

## Scoreboard

Use a harsh independent 0-5 score. A public release requires **at least 4/5 in every category**, not just a good weighted average.

| Criterion | 0/5 to 5/5 check |
| --- | --- |
| First-glance purpose | Player instantly knows that a 3-fighter squad battles over the reactor |
| Readable environment | Single coherent orbital deck, silhouette hierarchy, readable contrast, no false collision cues |
| Character distinction | Scout, Guardian, Striker silhouette/armor differences visible at normal zoom |
| Motion and feedback | Clear lane outcome, role-specific response, readable reactor pressure and no movement drift |
| Plan controls | Player can change each independent tactic, with selected fighter unmistakable |
| Responsiveness | 390px touch deck has 44px+ targets; 1440px desktop no overlaps/cutoffs |
| Game feel | The match is strategically interesting after three rounds, not a deterministic-looking RPS slideshow |
| Accessibility | Keyboard/mouse/touch, readable text, error recovery and reduction of motion where needed |
| Honesty | Local 3v3 clearly separate from one-plan deployed Sepolia FHE contract |

## Current known deficiencies

- The characters are vector placeholders. Original designed sprite sheets, complete directional idle/walk/attack/hit animation and sound are not yet implemented.
- The battlefield still uses presentational lanes. There is no collision, genuine navigation, or real-time positional combat.
- Full squad FHE contract is an undeployed research candidate and wallet UI is a separate single-tactic experiment.
- No external beginner playtest, subjective screenshot review, or production privacy/fairness audit has passed.
- Animation should account for reduced-motion preferences before release.

**Release guard:** don't mark this PR ready or advertise production-quality game visuals until a human screenshot review and real gameplay testing meet these criteria.


## Iteration update — 3 December 2026

The current isolated visual branch adds role-specific suit details, bounded local-practice combat choreography, a symmetric draw response, reactor containment pylons, service-core lights, lane beacons and conduit energy pulses. Character idle and arena ambient motion honor the operating system's reduced-motion preference. These are still procedural visual treatments. They do **not** satisfy the original-art, directional sprite animation, sound, human screenshot review or external playtest gates. Status remains **NOT APPROVED**.



## Navigation review — 3 December 2026

The desktop launcher cluster is now consolidated into one responsive toolbar. The mobile interface hides desktop-only Sepolia controls and labels every mobile mode launcher. Browser assertions check desktop launcher overlap/viewport bounds and mobile label completeness. This is a targeted layout correction; it does not itself complete the full command-deck/home-screen design or release acceptance.


## Tablet correction — 3 December 2026

The Hotseat entry is ordered first in the horizontally scrollable tablet toolbar so the primary local Arena entry remains visible at 768–1100px widths. The independent 820px hotseat browser check verifies viewport bounds, pointer targeting, open/close behavior and no browser errors. Awaiting the integrated rerun.


## Original model integration review — 3 December 2026

Exact R34 GLBs are now tracked under `public/models/` with the manifest and upstream creator license. The source hashes match the R34 record; three models, six faction instances, native clips. This does not recover the complete R34–R36 GAMBIT-specific source archives or clear third-party silhouette concerns.

Exact-head run 47114532032 at 8877e2e passed all four quality gates, but visual review **rejected** its actual Arena screenshot: orthographic camera translation displaced the rendered models over the lower command controls, leaving the lane markers empty. Mesh draw counts had allowed the defect through. The follow-up keeps the camera at the world origin with absolute orthographic bounds and requires all six projected anchors to be in the logical arena frame, with less than 0.5 logical pixel error. New screenshot review and CI remain mandatory. The mobile ENVELOP stage still crops the logical canvas; logical projection is not proof of all six fighters being visible on a physical phone. Final art acceptance remains NOT APPROVED.


## Mobile full-arena framing — 3 December 2026

Visual review of the R34 camera-fix artifact confirmed that the portrait `ENVELOP` stage cropped the left squad, despite all six anchors being inside the logical Phaser camera. The mobile stage now follows the complete 16:9 arena aspect ratio and Phaser uses `FIT`, so both teams remain visible rather than filling the portrait stage by cropping the battlefield. The browser matrix asserts exact stage/canvas containment and aspect ratio. The mobile command deck begins immediately below the full arena. The three-role browser test now waits for the ordered `123` lane trace and its completed marker with a bounded 15-second allowance for CI timer throttling, then independently asserts three effect starts. Final visual review and full CI remain mandatory.


## Portrait tactical viewport — 3 December 2026

The initial mobile FIT correction removed horizontal clipping but reduced the entire 16:9 desktop board to a small portrait thumbnail. It is superseded by a dedicated 4:3 portrait camera viewport: logical world x=180..1260, full battlefield height, both squads and reactor retained, outer decorative edges cropped. The stage is sized to the 4:3 view. The redundant Phaser desktop control strip is suppressed on portrait; the accessible DOM command deck is the only mobile input surface. HUD title is repositioned inside the portrait camera. Browser tests verify canvas containment/aspect, model anchors and the mobile deck's actual control flow. This is a mobile-specific composition, not approval of final art or physical-device performance.


## Portrait viewport refinement — 3 December 2026

The first 4:3 portrait composition showed both squads, but hiding the redundant Phaser control strip left unused space below the battlefield and clipped the outer team headings. The viewport is now 1080×700 (world x=180..1260, y=0..700): it keeps the HUD, three lanes, all six fighters and reactor while excluding the unused lower desktop-control area. The cyan/violet headings move inward on portrait. The 3D overlay is capped at 20fps during combat and 24fps while idle; Phaser remains responsible for gameplay and primary effects. This is a render-budget safeguard for low-power/software-rendered devices, not a claim of physical-device performance. Browser CI must still confirm timers, interactions and fresh screenshots.


## Local practice resolution timing — 3 December 2026

A reproducible browser case with a draw outcome left local practice in RESOLVING after only lanes 1 and 2 had presented. The strategy result was already committed atomically; the failure was in the staged presentation scheduler. Lane staging and end-of-round presentation now use bounded wall-clock callbacks with scene-shutdown cancellation. If the Phaser scene clock is paused, the scheduler resumes it and its tweens before continuing. Presentation exceptions are isolated from committed match results and counted for acceptance tests. Browser tests require three callback starts/completions, all three lane traces, zero effect errors and a completed round. This fallback is local-practice presentation only; it does not affect or reveal encrypted onchain results.


## Portrait viewport zoom refinement — 3 December 2026

The 1080×700 portrait frame retained every fighter but still left the teams visually small. The portrait camera now uses a 900×700 logical view (world x=270..1170), while fighter spawn x-coordinates are compressed 15% toward the reactor so all six models retain safe edge margins. Team headings and the GAMBIT masthead move inward. The portrait stage follows the 900:700 ratio; the desktop 1440×810 composition is unchanged. Mobile rematch now uses its actual DOM rematch control rather than a desktop-canvas coordinate. Browser evidence must confirm the full team silhouettes and controls at 390px.


## R35 weapon-effect reimplementation — 3 December 2026

The current PR #13 draft now has a dedicated Three.js weapon-effect layer driven only by settled local-practice outcomes. Scout hand pulses and Guardian muzzle/tracer effects use named original rig anchors. Striker's ribbon is sampled from sword-weighted skinned blade vertices, with a fixed 12-sample/66-vertex buffer and fading alpha. Only a winning fighter's own STRIKE activates the new weapon effect; draws do not invent a winner, Guard/Flank retain their previous treatment, and encrypted online results are not used to reconstruct lane-level action.

The R34 integrity test now checks the bone anchors and weighted blade geometry. The desktop/mobile browser tests require two rigs per role and exercise real Strike wins. This is a new source implementation against the exact R34 model binaries; the separate R35 archive and its original audio assets have not been recovered. R35 audio cues, Strike illustrations in review/results/operator dossiers, a separate two-rig Academy mount, human visual acceptance and physical-device performance remain open. CI is pending; this entry does not approve the art or PR for production.
