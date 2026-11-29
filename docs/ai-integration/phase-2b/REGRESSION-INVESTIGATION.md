# Regression Investigation: FIR StatusMap Color Token

## Finding

**Classification: PRE-EXISTING, UNRESOLVED source/test mismatch. Not caused by Phase 2A and not caused by a changed test expectation in this working tree.**

## Reproduction evidence

The last full `npm test` run during Phase 2A reported 59 passed and 1 failed. A targeted synthetic-only rerun on 2026-11-24 reported 16 passed and the same 1 failed. The failure is:

- Test: `statusmap cells, legend, counters, and popup share the approved CSS color tokens`
- File: `test/fir-statusmap.test.mjs`, line 60
- Expected: `#5B8DEF`
- Actual assertion value: `undefined` because the test regex accepts only uppercase hexadecimal characters after `#`, while the tracked CSS token value contains lowercase letters: `--fir-status-ui: #55d1aa`. Even if the regex were case-insensitive, the value would differ from the expected legacy blue.

Current sources disagree in two places:

- `assets/js/fir-status-presentation.mjs` defines UI blue as `#5B8DEF`.
- `assets/css/shared.css` defines `--fir-status-ui: #55d1aa`.
- `assets/css/fir-statusmap.css` routes the StatusMap UI color through that shared token.
- The regression test expects the shared token and StatusMap semantic palette to be `#5B8DEF`.

`git status --short` shows the test and the two CSS/model files are unchanged in the current worktree. `git show HEAD:assets/css/shared.css` confirms the tracked baseline token was already `#55d1aa`. Phase 2A changed only Vite’s build input plus new isolated AI files/docs; it did not modify StatusMap source or the test. This proves pre-existing mismatch, but does not prove which design value owner intended.

## Cause and status

- Pre-existing: **YES** — tracked source at HEAD already contains the mismatch.
- Caused by Phase 2A: **NO** — no StatusMap files/test changed in Phase 2A.
- Caused by changed test expectations: **NO evidence** — test file is unmodified from HEAD.
- Resolved: **NO** — intended token remains undecided. The regression investigation is complete, failure remains unresolved.

## Recommendation

Ask the product owner/design system owner whether StatusMap UI should use the legacy blue `#5B8DEF` or shared green token `#55d1aa`. Then update the relevant approved source and its test together in a separate explicitly authorized maintenance task. Preserve the protected dashboard pie chart; it is unrelated.

## Lint configuration

No `lint` script and no ESLint package/config exist in `package.json`/repository. Minimal future option: add ESLint with a flat config scoped first to JS/MJS/CJS under `assets/js`, `components`, `functions`, `scripts`, `test`, and `e2e`; declare browser globals for client code and Node globals for scripts/tests; add `npm run lint`. Run it on changed files first, then the whole repo in a separate baseline-cleanup effort. Do not use lint autofix as a substitute for reviewing existing findings. CSS lint can be a later separate addition if needed.
