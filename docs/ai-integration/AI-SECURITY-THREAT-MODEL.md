# AI Integration Security Threat Model

**Status:** PROPOSED controls; existing repository controls are noted as VERIFIED code facts only. Production configuration and deployed rules are not verified.

## Assets and trust boundaries

Assets: FIR/case/juvenile records, station mapping, credentials/tokens, role records, hearing/judgement data, notes/documents/audio, local drafts, AI approval tokens, audit trail, model endpoint credential, application integrity and availability. Boundaries: browser/PWA ↔ Firebase Auth; browser ↔ Firestore Rules; browser ↔ privileged Cloud Functions/Admin SDK; device-local runtime/storage; PWA ↔ any OpenAI generic endpoint; user content ↔ parser/model/renderer; browser ↔ telemetry/logging.

The current checked-in `firestore.admin-panel.rules` includes active-role/station checks for major case collections, but `firebase.json` and source do not prove the deployed rules. Firestore Rules do not constrain privileged Admin SDK access. Firebase App Check is a complementary abuse control, not user authentication or authorization. [Firebase App Check](https://firebase.google.com/docs/app-check)

## Threat register

| Threat / scenario | Impact | Likelihood | Existing control (VERIFIED) | Required control (PROPOSED) | Residual risk / verification | Release block? |
|---|---|---:|---|---|---|---|
| Sensitive prompt/identifier/record reaches OpenAI through tool args, history or retry | Critical privacy/legal exposure | Medium | No AI integration found | No free-text AI payload; closed allowlist; egress gateway + canary tests; block retries that serialize private context | Vendor/network audit still needed; zero-egress synthetic test | Yes |
| Malicious case note contains prompt injection | Critical unauthorized action/exfiltration | High | Existing app renders records; no AI data path | Treat all records as data; don't send them to model; tool allowlist, no model-write chain | Browser XSS may still alter local UI; injection fixtures | Yes |
| Unauthorized or cross-station Firestore read | Critical disclosure | Medium | Checked-in rules check station ownership and active roles; client queries are station-scoped | Verify deployed rules; rules emulator tests for all collections/queries; least-privilege role audit; deny-by-default | Production IAM/rules status unknown | Yes |
| Admin SDK Function authorizes incorrectly | Critical cross-station mutation/read | Medium | `saveFirMaster` checks caller role/station and transaction state; Rules deny Master client writes | Review every Admin SDK handler independently; use `request.auth` or verified token, station check, schema validation, least privilege, no model-admin tools | Other deployed handler auth/logging not fully reviewed; code review + emulator test | Yes |
| Stolen Auth token/session | High unauthorized case access | Medium | Firebase Auth and active role checks in app/rules | Short session/revocation policy; recent reauth for writes; secure device lock; server re-check on every tool/commit | Browser token theft remains possible; penetration and revoked-session tests | Yes for writes |
| Compromised browser/local storage exposes data | High disclosure/tampering | Medium | Service worker excludes authenticated pages/Firebase data; diary data locally stored | Minimize persistence; CSP/XSS prevention; secure dependencies; idle clear; optional at-rest crypto; device controls | Same-origin script can invoke keys and see plaintext; encryption is not a full boundary | Yes for storage promise |
| Local model prompt injection or hallucinated tool plan | High wrong-target query/action | Medium | No local model today | Deterministic parser first; model output untrusted, schema validation, never direct commit, user confirms exact target | Model reliability unknown; adversarial synthetic eval | Yes for any model-assisted write |
| Cloud logs/error messages include case payload | High secondary disclosure | Medium | Some password flows avoid echoing secrets; no AI logs exist | Fixed error codes; structured allowlisted logs; scrub request/response; disable payload logging; retention control | Production logging config unknown; canary log inspection | Yes |
| Browser OpenAI key exposure | High account/cost abuse | Medium | No key/request found; no AI dependency | If ever used, keep key server-side; Secret Manager; generic fixed payload gateway; rate/cost limits | Backend gateway is new attack surface; secret/IAM review | Yes |
| Approval replay or payload tampering | Critical unauthorized mutation | Medium | Existing normal UI confirmations; no AI approval system | One-time nonce, server-held immutable draft, payload digest, expiry, idempotency, actor binding, reauth and transaction | Needs schema/version support; replay/concurrency tests | Yes |
| Double execution/ambiguous network timeout | High duplicate mutation | Medium | Existing code has Firestore transactions in selected flows | Idempotency ledger/outbox; query operation status before retry | Cross-service exactly-once is not guaranteed; failure injection test | Yes |
| Concurrent edits/stale approval | High wrong field overwrite | High | Existing diary uses Firestore transaction; other writes vary | Version check, fresh revalidation, conflict state, new approval | Add/version field and audit; two-client race tests | Yes |
| Offline stale data / write queue sync | High wrong legal/hearing action | Medium | SW doesn't cache authenticated pages; Firestore persistent cache not configured | Mark stale/offline; no offline commit; refresh before approval; never silently queue AI mutations | In-memory state may be stale; simulated offline tests | Yes |
| Excessive model spend or abuse | Medium cost/service exhaustion | Medium | No model endpoint exists | No free prompt; quotas/rate limits; per-user budgets; circuit breaker; usage alerts | Operational thresholds need owner | No for baseline local-only; yes if OpenAI enabled |
| Denial of service / expensive broad queries | High service degradation and data exposure | Medium | Current app has station/year queries in multiple modules | Enforce page/window caps, rate limits, timeouts, cache limits; no arbitrary filters | Fleet/volume metrics unknown; load tests | Yes |
| Malicious/misleading generated HTML or link | High XSS/phishing | Medium | Existing app mostly constructs DOM, some templates use innerHTML | Closed component schema; textContent; CaseTrack-generated links; CSP; XSS tests | Static HTML injection surfaces need separate review | Yes |
| Device lost/unlocked / storage quota eviction | Medium–high disclosure or lost draft | Medium | Service worker caches static shell; browser stores diary info | Data minimization, idle clear, explicit saved state, encryption for at-rest risk reduction, recovery plan | Browser/device admin unavailable to web app; storage eviction varies | Yes if claiming protected local data |
| Cross-station aggregation leak through counts | High sensitive inference | Low–medium | Reads scoped at app/rules level | Aggregate only current authorized scope; cohort suppression; no OpenAI egress | Small cohorts may identify individuals; synthetic privacy test | Yes |
| Dependency/model supply chain compromise | Critical script exfiltration | Medium | `package-lock` pins installed dependency graph; static assets bundled | SBOM, vulnerability review, pin/model digest, signed/controlled model assets, CSP, change review | Browser/runtime vendors and CDN assets are external | Yes for model runtime |
| Data retention/erasure mismatch in OpenAI/Firebase/logs | High compliance exposure | Medium | No AI vendor data path exists | Contract/retention review; minimize provider data; no private payload by design | Deployed service retention not inspected | Yes |

## Existing control caveats

- Firebase Auth is authentication; it does not itself enforce station authorization.
- Firestore Rules apply to client SDK access, not Admin SDK operations. Each privileged Function must make its own caller/role/station checks.
- App Check can help reduce abuse from unauthorized clients but does not replace user Auth, Rules, or server authorization.
- Client-side role checks and disabled buttons are UX only, not enforcement.
- The Firebase config's client API key is not a substitute for a secret; no OpenAI API key may be placed in the frontend.
- Local encryption does not stop active XSS, compromised browser extensions, malicious same-origin scripts or unlocked-device access.

## Required release gates

1. Production Rules/Functions/IAM verification and station isolation tests.
2. No-sensitive-data egress assertions across all network/log/telemetry paths.
3. Synthetic prompt injection, XSS, malformed model output and malicious record text tests.
4. Write approval replay/tamper/conflict/idempotency and recent-reauth tests.
5. Dependency/SBOM and model-weight integrity review.
6. Storage retention, sign-out cleanup, offline and device-loss policy signoff.
7. Operations: rate/cost limits, alerts, retention and incident response.

## Status labels

- **VERIFIED:** code-level safeguards described in this document.
- **PROPOSED:** mitigations and release gates.
- **BLOCKED:** production console/IAM/logs/retention and fleet configuration are not inspected.
- **ASSUMED:** future services will follow least privilege and TLS; verify before release.


## Finding status legend

- **VERIFIED:** directly supported by inspected repository code/configuration or cited official documentation.
- **PROPOSED:** a design recommendation, contract, control or future implementation step; not present in the app today.
- **ASSUMED:** an unverified premise used to frame a recommendation; must be confirmed before relying on it.
- **BLOCKED:** could not be verified within Phase 1's read-only, no-production-access scope; the missing prerequisite is stated in the report.
- **REQUIRES OWNER DECISION:** a product, privacy, legal, operational or policy choice that repository evidence cannot decide.
