# Open Issues and Blockers

1. **Existing test failure:** the repository test suite has one failing status-map color-token assertion (`test/fir-statusmap.test.mjs:60`). This work did not touch that component; it remains a regression blocker requiring separate investigation.
2. **Lint command absent:** no lint script or ESLint dependency is configured. Add/approve a repository lint convention in a later maintenance task if linting is required.
3. **Owner gate limitation:** owner email verification is client-side UI gating only. It is suitable only for this no-data prototype and cannot protect production resources. The locally ignored `.env.local` supplies the owner allowlist. A production feature requires independently reviewed server-side authorization.
4. **No signed-in owner browser session:** actual Firebase Auth success was not verified in browser automation. The Auth email comparison and fail-closed cases are unit-tested; the UI used only its dev synthetic bypass in browser checks.
5. **Storage and assistant integrations are intentionally absent:** no Firestore read/write, persistence, case tool, or OpenAI request was implemented. All conversation content disappears at reload.
6. **Business rules:** BR-06 onward remain pending and are not implemented. Phase 1 repository documentation did not contain the descriptions of BR-01 to BR-05; the prototype uses only generic UI examples and encodes none of those rules.
7. **Compatibility scope:** responsive and axe checks ran in Chromium at desktop and one mobile viewport. Additional browsers, devices, and assistive technologies remain unverified.

Phase 2A is a non-production prototype and is not production-ready. Stop here pending owner approval before any real Firebase AI tool integration.
