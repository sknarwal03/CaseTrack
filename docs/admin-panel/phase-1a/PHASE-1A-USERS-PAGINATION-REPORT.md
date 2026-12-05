# Phase 1A — Admin Users pagination

Date: 3 December 2026 (Asia/Calcutta)

**Disposition: implementation complete; isolated acceptance PASS; authenticated Admin-route verification BLOCKED; final owner acceptance pending.** No deployment, commit, push, production account operation, or Phase 1B work was performed.

## Confirmed root cause and investigation

The service correctly returned a continuation token, and `setUsersStatus()` initially displayed Load More. The request's `finally` block then assigned `loadMoreButton.hidden = retryButton.hidden || !hasMore`. A successful response hides Retry (`retryButton.hidden === true`), so this expression always hid Load More, including when `hasMore === true`. This was reproduced with an isolated execution of the actual frontend source before the fix.

There were related defects beyond that line:

- `setUsersStatus()` independently used `showRetry || !hasMore`, coupling continuation visibility to error presentation.
- Rendering appended every returned record and incremented a raw count, with no UID deduplication.
- Session generation guarded authentication changes but did not invalidate a list within the same session. Refresh reset the cursor while an old response could still append records; a queued refresh did not prevent that stale mutation.
- Continuation HTTP 400 had no distinct recovery path; malformed/empty/repeated response tokens were accepted as strings.
- Pagination had no explicit busy semantics, loading button text, or recovery for keyboard focus when the last control disappeared.

Inspected `pages/admin-panel.html`, its linked styles, `assets/js/admin-panel.js`, `functions/admin-role-management.cjs`, `functions/index.js`, existing prototype Users tests, the master register, and Admin audit/verification notes. The endpoint is an authenticated HTTP GET Function (`onRequest`), not a Firebase callable Function. Root Functions source is the production implementation; the older prototype tests import a separate prototype module.

Backend investigation found no required production change: default page size is 50; requests from the frontend explicitly send `limit=50`; Firestore orders by document ID, reads `limit + 1`, emits at most `limit` records, and derives a token from the last emitted UID only if the extra record exists. Tokens are canonical base64url cursors consumed using `startAfter`. Invalid limits/tokens return 400. Authorization verifies the ID token and requires an active Admin without a pending password change. HTML already had native buttons, `hidden`, a polite status region, and a keyboard-focusable table wrapper. CSS did not cause the visibility defect.

## Files changed or added in Phase 1A

| File | Purpose |
|---|---|
| `assets/js/admin-panel.js` | Continuation state, deduplication, request serialization, refresh invalidation/abort, retry/reload, busy/focus handling |
| `assets/css/operator-management.css` | Disabled opacity/cursor scoped only to the three Users pagination controls |
| `package.json` | Include pagination regression tests in the normal `npm test` command |
| `test/admin-users-pagination.test.mjs` | 30 frontend regression cases against the actual script |
| `test/helpers/admin-users-fixture.mjs` | In-memory DOM/auth/fetch adapters and synthetic records |
| `functions/tests/admin-users-pagination.test.cjs` | 10 tests of the root production handler, parser and Firestore query with in-memory Firebase adapters |
| `scripts/verify-admin-users-pagination.mjs` | Repeatable, network-isolated Chromium viewport/theme/state checks and screenshots |
| `docs/ui-ux-audit/MASTER-UI-UX-ISSUE-REGISTER.md` | One new unique issue, UX-018, linking this evidence; existing unrelated issues remain open |
| This report, `visual-results.json`, screenshot PNGs and regression logs | Review evidence |

Pre-existing working-tree changes in `assets/css/shared.css`, `components/add-case/add-case.css`, and untracked `greeting-icons-preview.png` were preserved and are outside Phase 1A. No password-reset code, dashboard implementation, shared protected controls, Firestore Rules, backend authorization, or account records were modified.

## Before and after

| Condition | Before | After |
|---|---|---|
| Successful page with continuation | Load More hidden by finalization | Visible and enabled when idle |
| Page loading | Limited feedback | Visible disabled continuation, loading text, live status, `aria-busy=true` |
| Final page (`nextPageToken: null`) | Hidden, even though earlier pages also hid it | Hidden specifically on exhaustion; focus recovers to Refresh if the initiating control disappears |
| Repeated UID | Duplicate row and inflated count | First loaded UID retained; unique row/count only |
| Later-page network/server failure | Records generally remained, controls inconsistent | Existing rows and cursor retained; Retry and Load More recover without concurrent requests |
| Refresh during request/JSON parsing | Old response could mutate current list | List generation invalidates it synchronously; fetch aborts; one replacement request runs after the old request settles |
| Backend rejects cursor | Generic retry repeated bad cursor | Rows retained; invalid continuation disabled; Reload users or Refresh restarts from page one |

## Implementation details

Load More visibility derives only from the accepted backend continuation state, independently of Retry. Initial/reset/denied states have no authorized continuation. A failed page never erases a previously accepted continuation; an explicitly rejected token leaves the control visible but disabled until reload. Response tokens must be non-empty base64url-format strings of bounded length or `null`. Tokens that repeat the requested cursor or a consumed cursor are rejected before any rows are appended. The backend remains responsible for canonical cursor validation.

A UID set deduplicates within and across pages; counts derive from its size. A request lock is acquired before the first await, preventing double-clicks and overlapping pagination. Failed next-page requests preserve the cursor, all loaded rows, and the ability to retry. A rejected-cursor reload explicitly resets the list rather than claiming the old list is complete.

A separate list generation complements the existing authentication session generation. Refresh invalidates the old generation immediately and aborts its fetch. Guards run after token retrieval, fetch, and JSON parsing, and on error handling. A queued refresh is coalesced and runs after finalization, preserving serialization. Sign-out/account changes also invalidate and abort the old request. Stale success, error, and 403 responses cannot append rows or hide refreshed content. Existing 401 token refresh and server RBAC checks are preserved.

Native disabled controls, the existing focus outline and live status remain in use. Only Users controls receive a disabled visual cue. Focus moves to Refresh when a Load More/Retry that initiated a request disappears, including browsers that move focus to the body while disabling a button; focus is not stolen from another control.

## Mandatory scenario results

All results below are **isolated mocks**, not authenticated Firebase integration.

| Scenario | Expected | Actual |
|---|---|---|
| 0 users | Empty state, no continuation | PASS — empty message, 0 rows, 1 request, Load More hidden |
| 1 user | One row, no extra page | PASS — 1 row, 1 request |
| 49 users | All displayed | PASS — 49 unique rows, 1 request |
| 50 users | Button follows token | PASS — hidden with null token; separate case visible with continuation |
| 51 users | Remaining user accessible | PASS — 51 rows, 2 requests |
| 100 users | All accessible | PASS — 100 rows, 2 requests |
| 101 users | Multiple continuations | PASS — 101 rows, 3 requests |
| 250 users | All pages accessible | PASS — 250 rows, 5 requests |
| Duplicate UID | No duplicate rows | PASS — duplicates within/across pages suppressed, unique count correct |
| Network failure | Existing rows retained | PASS — prior rows/cursor preserved; controls restored |
| Retry after failure | Resume failed page | PASS — exact same continuation requested; new records appended |
| Rapid double-click | No overlapping request | PASS — only one continuation fetch; button disabled and table busy |
| Refresh during request | Ignore stale result | PASS — stale success/error/403/JSON ignored; one coalesced replacement request |
| Invalid pagination token | Controlled recovery | PASS — backend 400 before query; frontend retains rows and reloads from page one |
| Unauthorized access | Deny access | PASS — missing auth 401; Operator/revoked Admin/password-change-required Admin 403; continuation 403 clears rows and hides content |

Additional coverage: malformed/repeated/cyclic tokens, empty page with continuation, initial network retry, abort-aware fetch completion, HTTP 500, successful and unsuccessful 401 token refresh, sign-out during fetch, and keyboard focus after exhaustion. Root production backend tests traverse all eight dataset sizes, asserting query bounds, ordering, token generation/consumption, unique UIDs and approved response fields only.

## Visual verification and screenshots

Chromium checks use the actual Admin HTML, linked CSS and current pagination JS with synthetic auth/fetch. All other page scripts, Firebase configuration and SDKs are excluded. HTML is fulfilled from an intercepted synthetic URL; all other resource requests are blocked. This is a component/runtime fixture, not a logged-in application route. The shared-layout runtime is not exercised, other panel status text is inert, and background image resources are blocked. Screenshots intentionally show synthetic IDs only.

All **16 viewport/theme combinations** passed checks for visible enabled continuation, native keyboard Tab/Enter activation, computed visible focus outline, disabled/loading state and opacity, preserved records after error, successful Retry, final exhaustion, focus restoration, and no document-wide horizontal overflow. The existing wide Users table scrolls within its wrapper. Each combination has four 900px-high viewport screenshots (64 total), scrolled to the Users pagination area. Representative narrow/wide screenshots were also visually inspected; computed geometry/state results for every combination are in [visual-results.json](visual-results.json).

| Width | Dark: available/focus | Dark: loading/disabled | Light: available/focus | Light: loading/disabled |
|---:|---|---|---|---|
| 320 | [PNG](screenshots/dark-320-available-focus.png) | [PNG](screenshots/dark-320-loading-disabled.png) | [PNG](screenshots/light-320-available-focus.png) | [PNG](screenshots/light-320-loading-disabled.png) |
| 360 | [PNG](screenshots/dark-360-available-focus.png) | [PNG](screenshots/dark-360-loading-disabled.png) | [PNG](screenshots/light-360-available-focus.png) | [PNG](screenshots/light-360-loading-disabled.png) |
| 390 | [PNG](screenshots/dark-390-available-focus.png) | [PNG](screenshots/dark-390-loading-disabled.png) | [PNG](screenshots/light-390-available-focus.png) | [PNG](screenshots/light-390-loading-disabled.png) |
| 768 | [PNG](screenshots/dark-768-available-focus.png) | [PNG](screenshots/dark-768-loading-disabled.png) | [PNG](screenshots/light-768-available-focus.png) | [PNG](screenshots/light-768-loading-disabled.png) |
| 1024 | [PNG](screenshots/dark-1024-available-focus.png) | [PNG](screenshots/dark-1024-loading-disabled.png) | [PNG](screenshots/light-1024-available-focus.png) | [PNG](screenshots/light-1024-loading-disabled.png) |
| 1366 | [PNG](screenshots/dark-1366-available-focus.png) | [PNG](screenshots/dark-1366-loading-disabled.png) | [PNG](screenshots/light-1366-available-focus.png) | [PNG](screenshots/light-1366-loading-disabled.png) |
| 1536 | [PNG](screenshots/dark-1536-available-focus.png) | [PNG](screenshots/dark-1536-loading-disabled.png) | [PNG](screenshots/light-1536-available-focus.png) | [PNG](screenshots/light-1536-loading-disabled.png) |
| 1920 | [PNG](screenshots/dark-1920-available-focus.png) | [PNG](screenshots/dark-1920-loading-disabled.png) | [PNG](screenshots/light-1920-available-focus.png) | [PNG](screenshots/light-1920-loading-disabled.png) |

The matching error and exhaustion files use `screenshots/{theme}-{width}-error-retry.png` and `screenshots/{theme}-{width}-exhausted.png`; exact paths and measured states are listed in the JSON evidence.

## Regression results

| Command/check | Outcome |
|---|---|
| `node --test test/admin-users-pagination.test.mjs` | PASS — 30/30 frontend pagination tests; [log](pagination-tests.log) |
| `node --test functions/tests/admin-users-pagination.test.cjs functions/tests/operator-email.test.cjs functions/tests/password-setup.test.cjs` | PASS — 32/32 relevant root Functions mock/unit tests; [log](functions-tests.log) |
| `node scripts/verify-admin-users-pagination.mjs` | PASS — 16 combinations, 64 screenshots, no page JS errors |
| `npm run build` | PASS — existing large-chunk advisory remains; [log](build.log) |
| `npm test` | FAIL, unrelated baseline — 92 pass / 1 fail / 93 total; [log](npm-test.log) |
| `git diff --check` | PASS — no whitespace errors; LF-to-CRLF advisories for shared.css and the issue register are informational |

The unrelated failure is `test/fir-statusmap.test.mjs:47`, “statusmap cells, legend, counters, and popup share the approved CSS color tokens”. Its line 60 expects `--fir-status-ui` to match an uppercase six-digit hex value `#5B8DEF`, but the regex returns `undefined`. The same regex also returns no match against `git show HEAD:assets/css/shared.css`; other three status tokens match in both HEAD and the working tree. See [baseline comparison](unrelated-baseline.json). Phase 1A did not alter that file or this test. This failure was recorded separately and not repaired by modifying unrelated modules.

## Authenticated verification, limitations and acceptance

**Authenticated Admin-route verification: BLOCKED, not PASSED.** No authenticated local Admin session or running Auth/Firestore/Functions emulator stack was available at the configured local ports during review. The current standard Playwright harness (`e2e/playwright/global-setup.js`) seeds an Operator, while its network guard (`e2e/playwright/helpers.js`) explicitly returns 403 for `listUserRoles` and disables other Functions. It therefore cannot verify a successful authenticated Admin pagination flow unchanged. The separate older prototype Users tests target prototype source and require their own emulator environment; they were not represented as root production integration evidence. No production sign-in or production account was used to work around this.

The authorized mock path covers every mandatory scenario and every requested width/theme. It does not establish real Auth token issuance, deployed CORS/endpoint availability, real Firestore consistency under concurrent account changes, or full shared-layout authenticated integration. Firestore pagination is not a database snapshot: concurrent account changes may affect later pages; UID deduplication prevents duplicate rows, while explicit Refresh reloads from the beginning. No automatic backend retry/snapshot/search mechanism was introduced.

**Final acceptance status:** Phase 1A implementation and isolated acceptance are complete and ready for owner review. Live/authenticated acceptance remains BLOCKED, and the overall repository test suite still has the documented unrelated baseline failure. UX-018 is therefore not marked fully verified/closed. Stop at Phase 1A.
