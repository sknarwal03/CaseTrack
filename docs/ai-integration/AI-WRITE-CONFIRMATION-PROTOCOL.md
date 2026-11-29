# AI Write Confirmation Protocol

**Status:** PROPOSED. No AI write path exists today. Existing CaseTrack mutation flows remain unchanged by this assessment.

## State machine

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> VALIDATED: schema and domain checks pass
  DRAFT --> REJECTED: invalid or unauthorized
  VALIDATED --> PENDING_APPROVAL: preview shown
  VALIDATED --> REJECTED: validation fails
  PENDING_APPROVAL --> CANCELLED: user cancels
  PENDING_APPROVAL --> EXPIRED: approval TTL ends
  PENDING_APPROVAL --> APPROVED: explicit confirmation bound to digest
  PENDING_APPROVAL --> REJECTED: user declines
  APPROVED --> REVALIDATED: fresh auth + version + policy checks
  APPROVED --> EXPIRED: TTL/auth freshness lost
  REVALIDATED --> COMMITTED: atomic commit succeeds
  REVALIDATED --> CONFLICT: version changed
  REVALIDATED --> REJECTED: policy/validation changed
  REVALIDATED --> FAILED: definite operation failure
  COMMITTED --> [*]
  CANCELLED --> [*]
  EXPIRED --> [*]
  CONFLICT --> [*]
  REJECTED --> [*]
  FAILED --> [*]
```

No automatic transition from failure, conflict or expiration back to commit. A retry creates a new draft and requires new approval.

## Draft contents

Every draft contains, server-side or in an integrity-protected equivalent:

- Authenticated actor UID and resolved role/station context.
- Exact target FIR Master and exact proceeding document/collection; for nested people, an immutable member reference or validated stable ID.
- Proposed operation and allowlisted field changes.
- Previous values and proposed new values for the confirmation UI. This is sensitive and stays in CaseTrack/Firebase only where required; never in AI-provider messages or generic logs.
- Expected record version: preferably a monotonic `version` field or update timestamp plus transaction check. If the current schema has no reliable version, add a version mechanism in Phase 2 before enabling writes.
- Validation outcome, source data read time, risk classification, draft ID, expiry, random single-use approval nonce, canonical payload digest and idempotency key.
- Schema/ruleset version and policy version used during preparation.

## Approval binding and tamper resistance

1. Server creates an immutable proposal record keyed by a cryptographically random, unguessable draft ID. The canonical payload is stored server-side and hashed after deterministic serialization (canonical key order, normalized types, explicit null/absence semantics).
2. The PWA displays target station, FIR display identity, exact proceeding, all changed fields, before/after values, risk, warnings and expiry. Show enough independent identifying context to catch selection mistakes without hiding the sensitive data from the authorized user.
3. User performs an explicit confirmation action on this preview. Bind approval to `(actor UID, draft ID, payload digest, target refs, expected version, expiry, one-time nonce)`; do not accept “yes” from a model transcript or inferred intent.
4. Commit endpoint accepts only draft ID, one-time approval token and idempotency key. It loads the immutable draft itself; it ignores/rejects client-supplied replacement field values.
5. Endpoint reauthenticates the actor, rechecks current active role/station and policy, verifies digest/nonce/expiry/version, validates all fields again, then commits and consumes the approval atomically in a transaction.
6. Any request mutation invalidates the approval. Any changed target, value, field, validation result, role, station, version or ruleset requires a new proposal/preview/approval.

Existing Firebase Rules protect regular client paths, but privileged Admin SDK functions bypass those rules. Therefore the new endpoint must implement full authorization independently and must not use a service identity as a substitute for caller checks.

## Authentication and recent reauthentication

- Require a currently authenticated, active operator/admin as permitted for that tool; derive identity from verified Firebase token/server lookup.
- Require recent reauthentication for sensitive writes. Proposed policy: auth `auth_time` within 5 minutes at approval and commit, with a fresh challenge when older. This value is a proposed baseline; owner/security must approve exact threshold and supported auth factors.
- If session is revoked, role disabled, station assignment changed, password setup incomplete, or recent-auth window expires, reject and invalidate pending drafts.
- Do not place tokens, credentials or approval tokens in URLs, localStorage, logs, model context or browser telemetry. Keep short-lived approval material in memory and transmit over HTTPS to the authenticated endpoint.

## Concurrency, offline, retry and failure behavior

| Condition | Required behavior |
|---|---|
| Concurrent edit before approval | Revalidate preview source version immediately before approval; require the preview to refresh if stale. |
| Concurrent edit after approval | Transaction compares expected version. Set `CONFLICT`; return a generic fixed code; fetch latest only through authorized UI and build a new draft. Never auto-merge sensitive or legal fields. |
| Offline draft | Keep a non-committable local draft marked `OFFLINE / NOT SAVED`; do not mint approval token. On reconnect, re-read/validate, generate a new server draft and require fresh confirmation. |
| Stale approval | Reject after expiry or version/ruleset changes; transition to `EXPIRED` or `CONFLICT`; require a new preview/approval. |
| Duplicate/replayed commit | Unique idempotency key and consumed nonce; return prior operation status only to the same actor. Never apply mutation twice. |
| Network timeout after commit | Client queries operation ID/idempotency status; it does not blindly retry mutation. Server ledger reports committed vs not committed. |
| Definite server failure | Return fixed code/retryable flag with no payload/stack. Draft transitions to `FAILED`; a new draft is required if state may have changed. |
| Firestore transaction retries | Transaction callback must be deterministic and side-effect-free except writes. Email, OpenAI, external requests and audit side effects occur after committed state through a durable outbox if needed. |

## Scope restrictions

Initial AI-assisted writes must exclude automatic deletion, bulk disposal, privilege changes, station reassignment, identity merge, bulk edits, and unrestricted administrative actions. Case disposal should remain a user-authored explicit workflow with elevated human review until domain/legal rules are approved. The model never has a commit tool with raw field payload.

## Audit requirements

Record draft-created/validated/approved/rejected/expired/conflict/committed states with actor, server timestamp, action code, target references, schema/policy version, payload digest, expected/committed version, idempotency key, and decision reason. Do not log full prompts, records, old/new values or transcript. Protect audit storage with separate least-privilege access, retention and export controls. Production audit sink and retention are BLOCKED pending security review.

## Synthetic verification cases

- Missing/ambiguous target; wrong station; inactive/revoked user.
- Alter one proposed value after display; digest mismatch blocks commit.
- Tamper target FIR/proceeding, approval token, actor claim or version.
- Reuse approval token/idempotency key from another actor or twice.
- Expired draft, expired recent-auth window, changed role/ruleset.
- Two clients commit competing changes; exactly one wins and the loser conflicts.
- Server commits but response is dropped; retry returns prior status, no duplicate mutation.
- Offline approval attempt; no server action possible.
- Malicious note text in old/new values; rendered as literal text and never becomes instructions.
- Logs and errors contain no seeded synthetic sensitive value.

## Status labels

- **VERIFIED:** current app has multiple client write paths and `saveFirMaster` callable; hearing records use Firestore transactions; not all business mutations share one central AI-compatible commit endpoint.
- **PROPOSED:** state machine, server draft store, versioning, one-use approval and idempotency controls above.
- **BLOCKED:** owner-approved reauth window, audit sink/retention, version fields, authorization matrix and endpoint contract.


## Finding status legend

- **VERIFIED:** directly supported by inspected repository code/configuration or cited official documentation.
- **PROPOSED:** a design recommendation, contract, control or future implementation step; not present in the app today.
- **ASSUMED:** an unverified premise used to frame a recommendation; must be confirmed before relying on it.
- **BLOCKED:** could not be verified within Phase 1's read-only, no-production-access scope; the missing prerequisite is stated in the report.
- **REQUIRES OWNER DECISION:** a product, privacy, legal, operational or policy choice that repository evidence cannot decide.
