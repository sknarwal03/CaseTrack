# Approved boundary update

See [recovery verification](PHASE-1B-RECOVERY-AND-RECONCILIATION-VERIFICATION.md). Architecture R3/R5/R6 is approved and local core tested; production reconciliation remains disabled due designation/global replay binding. Post-intent holds remain indefinite. No production intervention authorized.

---

## Historical material retained; superseded where conflicting

<!-- PHASE1B_PRE_INTEGRATION -->


# Password reset recovery and privileged intervention runbook

**No production intervention is authorized or executed by this document. No generic unlock is available.** Reconciliation authority, audit and safe-closure algorithms remain unapproved; the endpoint denies state-changing actions.

## Allowed status review

A current active Admin may call the authorized metadata status endpoint for a known operation ID. Record UID, operation ID, phase/step, confirmed/unknown outcomes and safe reference codes only. Never copy temporary credentials, bearer tokens, recovery URLs or raw exceptions into an incident record. Status inspection cannot release a hold or infer which password won.

## Interpret operation state

| State | Required interpretation / action |
|---|---|
| No reservation established | No new core Auth dispatch occurred. Same-ID retry only after uncertainty about reservation commit is resolved |
| `pending/reserved` | Gate/ownership committed. No automatic restoration or takeover; request authorized review |
| Intent without acknowledgement | Treat as unresolved, even when explicit recovery phase could not be written |
| `recovery_required` | Preserve gate, lock and evidence. Do not use a new UUID to bypass it |
| `completed` | Password/revocation and completion audit were confirmed. Status/replay cannot return credentials |
| Lost completed credential | Do not retrieve/regenerate it. New issuance needs authorized review and a safe new operation after applicable holds are resolved |
| `failed_safely_recovered` | Schema-compatible only; current core never emits it because no automatic closure algorithm is approved |

## Exceptional intervention gate

1. Obtain explicit owner/designated security-authority approval and verify that authority also remains an active Admin. The designation mechanism is a release blocker, not an ordinary Admin assertion.
2. Identify the exact target, operation ID, execution ID and expected epoch. Preserve existing evidence; do not delete locks/journals or reset epochs.
3. Assess potentially in-flight Auth requests. Time elapsed, unchanged disabled state, role values and token metadata are insufficient proof of safe closure.
4. Use only an independently approved action/payload/audit contract. If no safe closure is established, stop and retain the hold.
5. Never enable an account, reissue a password, restore a gate or override a suspension as an improvised compensation. Direct Console/Admin SDK action requires its own explicit exceptional authorization.
6. A future approved action must create its audit atomically with metadata transitions and verify final state. Record a sanitized outcome and remaining uncertainty.

## Guarantees not provided

Auth and Firestore are not one transaction. A Firestore epoch cannot cancel an already dispatched Auth call. Console/external Admin SDK and direct client credential changes can bypass application coordination. Rules do not constrain privileged server access. Account metadata does not reveal the effective password. Credential delivery cannot be atomic with every later suspension, and lost credentials cannot be recovered from metadata. This runbook does not implement B4.
