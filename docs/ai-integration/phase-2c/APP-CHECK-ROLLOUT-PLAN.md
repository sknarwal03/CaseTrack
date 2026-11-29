# App Check Rollout Plan

## Current assessment

**BLOCKED / not configured in inspected evidence.** Phase 2B found no App Check initialization in checked-in app or Functions source, and the inspected Firebase project service metadata contained no App Check services. No enforcement was enabled during this work. Client/browser support, registered provider settings, metrics and valid-token rates have not been demonstrated.

App Check supplements Authentication and Firestore Rules; it does not replace either and does not establish a user's role or station access.

## Compatibility assessment required

CaseTrack is a browser PWA. Before rollout, inventory supported browsers, installed-PWA modes, embedded/managed browsers, service-worker behavior, offline use, local development, preview/staging origins, and all Firebase products used by the client. Select and document an App Check web provider supported by the deployed clients and organizational policy. Confirm provider quotas, privacy disclosures, CSP, domain registration and token refresh behavior from current official Firebase guidance before implementation.

Keep debug tokens confined to local development; never check them into source, expose them in build output, or use them as production bypasses. Ensure service workers do not cache App Check tokens or sensitive responses beyond existing approved policy.

## Staged rollout (enforcement stays off until approved)

1. Register the exact CaseTrack web app/provider in a non-production Firebase project; test on supported browsers and PWA install modes.
2. Add client initialization behind a controlled release only after owner approval. Test offline operation, auth refresh, tab restoration, clock drift and browser privacy restrictions.
3. Observe App Check request metrics in monitoring-only mode. Segment invalid/missing requests by app version, browser family and endpoint without recording case content or tokens.
4. Establish a stable valid-token baseline that covers all supported clients and administrative workflows. Resolve all unexpected missing/invalid traffic and document fallback UX.
5. Stage enforcement for a low-risk Firebase service in a non-production project, then use a limited production cohort only after explicit approval and rollback rehearsal.
6. Expand gradually while monitoring denied requests, support reports, offline impact and application error rates. Pause rollout on unexplained drops or client incompatibility.

## Acceptance criteria before enforcement

- Provider and supported client matrix approved; valid-token rates meet an owner-approved threshold across each supported client/version.
- No unaccounted missing/invalid traffic in the observation window.
- Auth and Firestore Rules remain independently tested; no claim that App Check fixes cross-station authorization.
- Offline/PWA and administrative workflows pass in supported environments.
- Alerts, owner/on-call contact, staged rollout and rollback tested.
- Privacy/logging review confirms no App Check token or case content is emitted to unapproved telemetry.

**Current decision: enforcement OFF.** This report proposes no project or client configuration change.
