# CaseTrack Phase 1A — Responsive Branding Verification

## Summary

The theme variants now use equal canvas dimensions and the same rendered CSS slot sizes. Light artwork was enlarged to the dark variant's visible height while preserving its source aspect ratio. Standalone icons now have identical measured visible bounds. Branding is icon-only below 768px and horizontal at every width from 768px upward.

The local Chromium matrix covered all 38 requested viewport/theme combinations. The responsive mode, accessible link name, header fit and no-overflow checks passed in all 38. The horizontal logo still differs by 2.07% in visible width because the supplied variants have different source aspect ratios; meeting the <=1% criterion would require distortion or clipping. That acceptance criterion is therefore recorded as failed, not passed. The owner's actual laptop browser session could not be accessed, so that check is blocked.

## Implementation

- `assets/js/shared-layout.js`: changed the `<picture><source>` media condition from 1023px to 767px.
- `assets/css/shared.css`: horizontal logo is 142 × 32px from 768–1023px, 165 × 38px from 1024–1199px, and retains 190 × 44px at 1200px and above. Icon slots remain 32px below 480px and 36px from 480–767px. Existing `object-fit: contain` remains in effect.
- Normalized both PNG and WebP horizontal/icon light/dark pairs. The logo and icon dimensions are in [ASSET-COMPARISON.md](ASSET-COMPARISON.md).
- No theme code, Firebase, PWA manifest, or unrelated component was changed for this phase.

## Verification results

| Check | Result | Evidence |
|---|---|---|
| Requested responsive matrix | 38/38 passed | [VIEWPORT-MATRIX.md](VIEWPORT-MATRIX.md) and 38 viewport screenshots |
| Breakpoint behavior | 767 icon; 768 and above horizontal | Matrix includes 767, 768, 769, 1023 and 1024px in both themes |
| Theme sizing | Icons equal; logo height equal; horizontal width differs 2.07% | [ASSET-COMPARISON.md](ASSET-COMPARISON.md) |
| Header clipping / horizontal overflow | 0/38 failures | Measured in browser |
| Brand-to-search clearance at widths >=768px | Minimum 7px across 24 combinations | Measured from rendered element bounds |
| Branding link accessible name | `CaseTrack`, 38/38 | Measured from the rendered anchor; keyboard focus behavior uses the existing global `:focus-visible` rule |
| Theme toggle and stored preference | Passed | Browser toggled dark to light, confirmed `localStorage`, then reloaded and retained light theme |
| Branding keyboard focus | Passed | Tab navigation reached the brand link; `:focus-visible` was true, outline width was 2px, accessible name was `CaseTrack` |
| Actual laptop viewport | Blocked | The live authenticated Chrome window could not be controlled or queried from this session. The 1366 × 768 automated viewport is not claimed as the laptop viewport. |
| `npm run build` | Passed | Vite production build completed. It emitted the repository's existing large-chunk warning. |
| `npm test` | 62 passed, 1 failed | Existing unrelated failure: `test/fir-statusmap.test.mjs:60` expects missing `#5B8DEF` color token. |
| `git diff --check` | Passed | Exit code 0; Git printed existing line-ending conversion warnings. |

### Counted outcomes

- Passed: 38 responsive combinations, 1 theme/focus E2E interaction check, 1 production build, 1 diff check.
- Failed: 1 acceptance check (horizontal visible-width difference exceeds 1%); 1 existing unit test.
- Blocked: 1 actual-laptop browser check.
- Browser screenshot count: 38.

## Screenshot evidence

All 38 post-change viewport captures are indexed in [SCREENSHOT-INDEX.md](SCREENSHOT-INDEX.md). Captures are 768px high and were taken from the local app in an authenticated synthetic test session backed by Firebase emulators. They are not production data or the owner's current Chrome session.
