"use strict";

// Production enablement is intentionally unavailable. No environment variable,
// client flag, missing document, or elapsed timeout can bypass this release gate.
// CT-ADMIN-P1B-A4/C2: all security writers must be coordinated before cutover.
const blockers=Object.freeze([
    'R7 global Firebase Auth mutation prevention is not established',
    'production authority UIDs/executor are not designated',
    'deployed Rules and effective inherited IAM verification are incomplete',
    'all-writer acceptance, old-worker quiescence and cutover remain unverified',
    'global reconciliation-ID binding requires a separately approved storage contract',
    'production maintenance, deployment and reset enablement are not authorized'
]);
module.exports = Object.freeze({ coordinatedWritersReady: () => false, blockers });

