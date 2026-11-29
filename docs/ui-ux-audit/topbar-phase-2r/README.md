# Phase 2R: visual candidates for owner review

These are isolated browser previews, not application styling. No candidate has been selected or installed. The screenshots show the current dashboard at 1366 × 768 using a synthetic operator and local Firebase emulators; they do not show the owner's authenticated account or real case data.

| Material | Light | Dark | Preview CSS |
| --- | --- | --- | --- |
| Current baseline | [Dashboard](screenshots/light-baseline.png) · [Closeup](screenshots/light-baseline-closeup.png) | [Dashboard](screenshots/dark-baseline.png) · [Closeup](screenshots/dark-baseline-closeup.png) | Existing app CSS |
| A — subtle | [Dashboard](screenshots/light-a.png) · [Closeup](screenshots/light-a-closeup.png) | [Dashboard](screenshots/dark-a.png) · [Closeup](screenshots/dark-a-closeup.png) | [Candidate A](candidate-a.css) |
| B — medium | [Dashboard](screenshots/light-b.png) · [Closeup](screenshots/light-b-closeup.png) | [Dashboard](screenshots/dark-b.png) · [Closeup](screenshots/dark-b-closeup.png) | [Candidate B](candidate-b.css) |
| C — pronounced | [Dashboard](screenshots/light-c.png) · [Closeup](screenshots/light-c-closeup.png) | [Dashboard](screenshots/dark-c.png) · [Closeup](screenshots/dark-c-closeup.png) | [Candidate C](candidate-c.css) |

[Light comparison with supplied reference](comparison-light.png) · [Dark comparison with supplied reference](comparison-dark.png)

All three candidates use an upper-left radial reflection, a lower-right teal refraction, translucent theme-specific fill, inset lower edge and directional plus diffuse shadows. A, B and C progressively increase reflection, refraction and shadow strength. Backdrop filtering is 16px blur and 135% saturation in previews; geometry comes from the existing app. CSS files contain the exact applied values.

Measured topbar bounds are x=5, y=5, width=1356, height=60 CSS pixels for baseline and each candidate in both themes. Full captured computed surface styles are in [light](light-computed.json) and [dark](dark-computed.json). Previews use a synthetic session and are visual evidence only: they do not establish real-account behavior, contrast compliance or responsive behavior outside this viewport. Browser rendering and a border can affect the apparent control alignment; verify the selected implementation before approval.

Reproduction scripts are [capture.mjs](capture.mjs) and [make-comparison.mjs](make-comparison.mjs); the latter uses the supplied reference at its original local path. The capture script starts from separately running local E2E servers and seeds an emulator-only synthetic account.
