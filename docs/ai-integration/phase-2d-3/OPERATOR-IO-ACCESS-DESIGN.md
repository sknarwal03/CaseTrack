# Operator IO Access Design

## Implemented local boundary

- `firestore.admin-panel.rules` allows an active Operator to read an IO record only when `resource.data.policeStationId` matches the trusted active role's assigned station and the station exists. Admin retains the existing shared management access.
- Operator collection queries must include `where('policeStationId', '==', assignedStationId)`. Both the Add Case IO selector (`components/add-case/add-case.js`) and Manage IO read path (`assets/js/manage-io.js`) issue station-scoped operator queries.
- Admin IO creates/updates require an existing station, bounded fields, string/bool types and server timestamps. Operators cannot create/update/delete IO records. Manage IO is read-only for Operators.
- Admin edits propagate IO snapshots only to cases whose `policeStationId` matches that IO's assigned station.

## Data shape and privacy limits

The operator-visible fields match current UI use: rank, name, belt number, mobile, active state, station ID, and optional timestamps. The application also accepts legacy `beltNo`/`mobileNo` aliases. Admin write rules reject extra fields in new/updated request documents.

Firestore Rules cannot project selected fields from a document returned by a list query. They can enforce station match and the client-write schema, but existing deployed documents were not inspected. Any legacy record containing unapproved extra fields must be reviewed/sanitized before operator reads are enabled. The UI intentionally does not assume existing records are compliant. No production IO data was read.

## Required follow-up

In a separately approved local migration plan, enumerate schema variants using synthetic fixtures, define owner review for real directory field inventory, assign unscoped legacy records to a verified station through Admin workflow, remove/move any administrative fields, test no cross-station enumeration, then compare candidate Rules against deployed data patterns before rollout.
