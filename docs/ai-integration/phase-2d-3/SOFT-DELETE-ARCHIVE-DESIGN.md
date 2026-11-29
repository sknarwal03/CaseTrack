# Soft-Delete / Archive Design

## Current behavior

No archive schema or operation was implemented. Firestore Rules deny client hard delete on `cases`, `linkedCases`, and `firMasters`, and the Add Case UI now hides saved proceeding and Master delete actions. Unsaved local draft removal remains available because it does not mutate Firestore.

## Blocker

An `archived` state could alter which proceedings count for BR-01–05, whether successor/predecessor links remain valid, and whether restoration reopens a prior aggregate state. The owner has not defined those semantics. Therefore archive fields, archive handlers, restore operations and audit events remain disabled. The rules test confirms a client cannot add `archived: true` to an existing proceeding.

## Required design before implementation

Owner decision must define archive inclusion in aggregate status, permitted actor/role, station scope, required reason, retention period, restoration authorization, handling of linked proceedings, audit retention/read access, and concurrency behavior. Then implement only through a trusted transaction that writes a protected audit event with actor UID, server timestamp, reason, target and field-level before/after state. Archive restoration must be a separate explicit action; hard delete remains denied.
