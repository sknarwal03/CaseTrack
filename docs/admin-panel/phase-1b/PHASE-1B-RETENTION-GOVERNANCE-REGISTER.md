# Retention governance

OWNER APPROVED CT-ADMIN-P1B-A2/R8: indefinite metadata retention, restricted access, no TTL/automatic deletion/lock expiry. Accountable owner **Shivkumar Narwal**. Annual review; first review within12months after any future production enablement. Enablement has not occurred, so no fabricated calendar due date is assigned. This identity is not an approved reconciliation UID.

Retain reset operations, parent epochs/ownership, S1 attempts, setup security metadata, role revisions/markers, reset/reconciliation events, authority configuration/history and existing provisioning/role request journals. Purposes: execution ownership, replay prevention, incident attribution and immutable transition evidence. UIDs link security activity to people; restrict server/IAM access, incident exports and operational copies. Firestore storage/read/write costs grow with operations and transaction retries; no deletion is authorized to control cost.

Never retain passwords/password hashes/ID tokens/setup tokens/raw exceptions in new journals/audits. Existing setup registry's approved one-time tokenHash remains only its existing token verifier, removed on use/revoke; not a reset credential journal. No real credentials entered reports/screenshots.

Annual review records access/principal inventory, retained categories, UID/privacy implications, volume/cost, unresolved holds and continued need. Review is not deletion authorization. Future archive must preserve dedup IDs/epochs/unresolved evidence and needs separate schema/operational approval. No archive or cleanup tool was implemented.
