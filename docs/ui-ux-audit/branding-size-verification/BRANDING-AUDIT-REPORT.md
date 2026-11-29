# CaseTrack live responsive branding audit

**Status: partial; authenticated live-browser verification is blocked. No application changes were made.**

## What was inspected

- Read-only pixel analysis of all four supplied WebP assets using browser image decoding and canvas alpha bounds.
- Existing authenticated local E2E screenshot/measurement artifacts from the prior branding verification, captured at 768 px height. Twenty-four matching screenshots were copied into this audit folder and explicitly labeled historical in the screenshot index.
- Current source breakpoint selectors and picture source declaration.
- A fresh browser navigation to the local dashboard URL. Without an authenticated session, the app redirected to the login page.

## Live browser blocker

Chrome is running with a CaseTrack Dashboard window, but this session has no shared desktop/browser-control tool and Chrome was not started with a DevTools remote-debugging endpoint. A separate browser session to the local dashboard redirected to `pages/login.html`. I did not access the Chrome profile, retrieve stored credentials, seed an emulator, create an account, or write Firestore data. Therefore I could not inspect the authenticated live tab, resize it, test the 28 requested combinations, capture a current laptop viewport, or freshly test the breakpoint edge pixels.

The prior authenticated local E2E evidence is useful for comparison but is not a substitute for the requested live audit. Widths 414 and 1280 were not included in that earlier run. All four requested theme combinations at those widths, plus fresh rechecks of the other 24, remain blocked.

## Asset-level finding

The light and dark assets are **not visually normalized**. With the same CSS slot, the light artwork appears smaller because its logo and icon files have more perceptual transparent padding and different horizontal-logo aspect ratios.

- In a 190×44 px horizontal slot, the visible artwork measures approximately **148.8×39.1 px dark** versus **131.2×35.3 px light** (alpha threshold >16/255). The light artwork is about **17.6 px (11.8%) narrower** and **3.9 px (9.9%) shorter**.
- The wordmark alone measures approximately **103.9×23.1 px dark** versus **95.3×21.8 px light**. The light wordmark is about **8.6 px (8.3%) narrower** and **1.3 px (5.6%) shorter**.
- In a 36×36 px icon slot, visible artwork is about **33.9×32.7 px dark** versus **30.0×28.9 px light**. The light icon is about **3.9 px (11.5%) narrower** and **3.8 px (11.7%) shorter**.

See [asset dimensions and alpha bounds](ASSET-DIMENSIONS-COMPARISON.md) for the measurement method and values.

## Responsive range from source and prior measurements

The current `<source>` uses `(max-width: 1023px)` for the icon-only asset. The first horizontal-logo width is therefore **1024 px**. No container queries were found. Prior authenticated E2E artifacts show icon-only at 980 px and horizontal at 1024 px, but the requested live checks at 1023 and 1025 were not available. See the [breakpoint report](RESPONSIVE-BREAKPOINT-REPORT.md).

## Historical narrow-width issue

The prior browser metadata reports a 372 px body scroll width at 320 and 360 px, with the topbar's existing right-side controls extending to x≈372 px. At 320 px that is about 52 px beyond the viewport, and at 360 px about 12 px. The brand/search pair did not overlap in those captures. This is a pre-existing topbar control overflow, not a fresh live finding; it was not changed.

## Recommendation (not implemented)

Normalize the light and dark exports to the same canvas size, aspect ratio, and visible-artwork bounds, preserving alpha. In particular, reduce the light variants' excess transparent margins. Then repeat the live authenticated viewport matrix and adjust slot/object-position only if the normalized exports still appear different.

## Check counts

- Asset-level pixel checks: **4 passed, 0 failed**.
- Requested fresh authenticated Dashboard combinations: **0 passed, 0 failed, 28 blocked**.
- Historical authenticated local E2E screenshots available for overlapping widths: **24 of 28** (not counted as fresh passes).
- Fresh B−1/B/B+1 edge matrix in both themes: **0 passed, 0 failed, 6 blocked**; 1024 px is present only in historical evidence.
- Actual laptop viewport with ChatGPT side panel closed: **blocked** because there is no desktop-control capability in this session.

No application source, branding asset, Firestore data, PWA manifest, or deployment state was modified. Only audit documents and screenshot evidence were written.
