# Phase 2D-1 Implementation Summary

**Date:** 2026-11-24  
**Scope:** Local Firestore Rules, synthetic emulator tests, compatibility analysis and IAM proposal only.

## Result

Implemented a deny-by-default local Rules candidate in `firestore.admin-panel.rules` and added a synthetic authorization suite in `test/firestore-authorization.rules.test.mjs`. The Firebase emulator ran with project ID `demo-casetrack-rules`; no authenticated Firebase CLI operation, production connection, production data, deployment, or AI request was used.

**Local Rules suite: PASS — 10 tests, 10 passed, 0 failed.**  
**Existing repository suite: FAIL — 60 tests, 59 passed, 1 failed.** The failure is the previously known status-map color-token expectation (`test/fir-statusmap.test.mjs`), unrelated to these Rules changes.  
**Build: PASS** with the existing large-chunk warning.

## Important compatibility result

The candidate deliberately denies or constrains writes that current UI code performs directly: FIR Master status/file-number and delete operations; legacy FIR migration/link creation and updates; proceeding deletion/detachment; legacy status refresh; operator access to IO records; shared preferences; and some crime-head workflows. The current app must be migrated to validated server operations or the owner must approve narrowly scoped rules for each workflow before deployment. These paths were not opened up for test convenience.

PO cases and register/hearing data use the `cases` collection in the inspected source; tests cover synthetic station-owned records with those workflow labels. A distinct PO-specific collection/rule contract was not found. AI real-data tools remain disabled.

## Security gate summary

| Gate | Status | Evidence |
|---|---|---|
| Credential containment | **BLOCKED** | Google-side revocation cannot be independently verified here. No authenticated Firebase CLI operation was performed. |
| Local deny-by-default Rules | **PASS** | Candidate has explicit matches and a catch-all deny; emulator suite passed. |
| Station isolation | **PASS (tested candidate)** | Synthetic cross-station direct reads, writes and queries denied; assigned-station access allowed. |
| Existing workflow compatibility | **FAIL / BLOCKED** | Direct application writes conflict with strict candidate policy; details in compatibility report. |
| IAM preparation | **PASS (proposal only)** | Least-privilege plan prepared; no IAM binding changed. |
| Production deployment readiness | **BLOCKED** | Credential containment, workflow migration/approval, full compatibility regression and owner approval remain outstanding. |

The local candidate is **not ready for separately approved controlled deployment**. See `DEPLOYMENT-READINESS.md`.
