# Local design candidate evidence

Captured 2026-12-05 from the local, unpushed candidate on top of `df440270d16e8737f3957c16c293849c1c6c247d`. These files document a candidate under the mandatory design HOLD; they are not acceptance or a matched comparison.

| Evidence | Capture |
| --- | --- |
| `desktop-1440-ready.png`, `desktop-1440-first-resolution.png` | Playwright Chromium, 1440×900. Ready and active first-round local-practice frames. |
| `mobile-390x844-ready.png`, `mobile-390x844-first-resolution.png` | Playwright Chromium emulating a 390×844 touch viewport. Ready and active first-round frames. |
| `physical-desktop-1440-ready.png`, `physical-desktop-1440-first-resolution.png` | Visible Chromium on Windows, Intel UHD Graphics 620 through ANGLE/Direct3D11, 1440×900. Local practice only. |
| `physical-desktop-performance.json` | Four actual five-round matches and three rematches on the physical desktop. Contains GPU identity, frame intervals, renderer counts, actor projections, texture cleanup, context-loss and browser-error results. |
| `mobile-four-match-rematch.json` | Four five-round matches and three rematches at an emulated 390×844 viewport. Includes lane order, role effects, audio requests/starts, renderer counters and cleanup. Headless GPU reports are not hardware performance evidence. |

The desktop profile measured 59.88fps median and 16.8ms p95 over 1,800 browser-frame intervals. The measured median is just below the strict >=60fps desktop gate. No physical mobile profile is included. There is no matched pre-change baseline or independent reviewer/audio scorecard in this folder.
