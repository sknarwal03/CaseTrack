# B3 correction and complete rerun

Original test at functions/tests/password-setup-completion.firestore-emulator.test.cjs:50 assumed first input won at old187. Original observed400 versus200 preceded by one winner/one update/used token. The assertion source and isolated dependencies matched pre-Phase1B HEAD; no historical pre-Phase1B B3 execution baseline existed.

Corrected test binds each password to its response, selects the sole200, authenticates winner and rejects loser. Retains one-update/token-used/replay/ambiguity/finalization/rate-limit assertions. Cases include unconstrained contention and deterministic A/B claim winners; no password/token logging. New fixture migration explicitly seeds synthetic revision/gate metadata and v2 issuance; deliberately wrong gate is changed after valid issuance. markUsed fixture now models confirmed journal phases, not a bypass.

Initial corrected pre-integration run PASS1/1 (integrated/b3-corrected-before-integration.log). Integrated B3 run PASS1/1 (integrated/b3-integrated.log). Final full Functions emulator command includes complete corrected B3 again; final-emulator-verification.log is current authority. Test timeout was not increased.

Command: firebase emulators:exec --only firestore,auth --project demo-casetrack-password-b3 --config firebase.json "node scripts/run-phase1b-emulator-tests.cjs --all-functions --rules". Wrapper enforces loopback/demo, sequential file execution and consistent B3 default Auth project. This avoids the earlier separate default-project line108 issue. No genuine B3 implementation defect was hidden by accepting both passwords/removing checks.
