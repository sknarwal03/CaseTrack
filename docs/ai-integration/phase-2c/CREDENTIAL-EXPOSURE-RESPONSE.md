# Credential Exposure Response

## Exposure evidence

During the prior Phase 2B assessment, the command `firebase login:list --json` was run. Its tool output included Firebase CLI OAuth credential material. This report intentionally does not reproduce, quote, hash, copy or store any credential value. The known exposure locations are the command's captured tool output and the associated conversation/transcript. The material was not added to Phase 2B or Phase 2C report files.

A local ignored `firebase-debug.log` was known to exist in the workspace; its contents were not inspected in this assessment. Its credential content is therefore **unknown**, not confirmed. Other shell/IDE/Codex logs or screenshots may retain command output. Do not print or paste the file contents during review.

## Owner response — perform from a trusted device

The owner should complete these steps. No revocation or reauthentication was executed by this assessment.

1. **Revoke the exposed OAuth grant/session.** In the Google Account used for Firebase CLI, open **Security → Your connections to third-party apps and services** (labels may vary), locate the Firebase CLI/Google Firebase CLI OAuth connection, and remove/revoke its access. If multiple Firebase CLI connections are listed, revoke the relevant active connection(s). This revokes the OAuth grant; it does not rotate Firebase project configuration or an API key.
2. **Remove the local CLI session.** In a trusted terminal under the same Windows user profile, run `firebase logout`. This clears the local Firebase CLI login and may revoke that session. Do not redirect its output into a shared log. Because session revocation is security-sensitive, run this only as the owner.
3. **Reauthenticate only after revocation.** Run `firebase login` interactively in a trusted terminal and complete browser authentication. Verify the account through the normal interactive CLI account listing only if necessary; never use JSON output or any command/flag that prints auth tokens. Do not share screenshots or terminal output containing tokens.
4. **Review retained copies without displaying them.** Check the Codex conversation/tool transcript, terminal scrollback, IDE logs, any configured PowerShell transcription, and local Firebase CLI diagnostic log locations. Quarantine/delete credential-bearing captures according to the owner's retention policy. Do not upload them to issue trackers or include them in this repository. Treat the existing `firebase-debug.log` as potentially sensitive until reviewed locally; do not paste its contents into chat.
5. **Confirm clean state.** Confirm the old grant is absent in the account security page, then confirm the intended Firebase account can authenticate anew. Record only date, account identity if appropriate, and completion status—never credential values.
6. **Escalate if broader exposure is found.** If a service-account key or other long-lived credential is discovered, identify its principal without printing the key, disable/rotate through the owner-approved procedure, and audit its use. OAuth CLI credentials and service-account keys are different credential types.

## Containment notes

- Do not run `firebase login:list --json`, inspect token-bearing output, or copy credential values into reports.
- Do not commit logs, CLI state files, `.secret.local`, or environment files. Preserve the current working tree; cleanup should target only owner-confirmed credential-bearing copies.
- If transcript deletion is unavailable, treat the transcript as sensitive and restrict access/retention through the applicable account controls.

**Status: FAIL until owner confirms revocation and clean reauthentication.** No credential revocation was performed because the owner has not authorized that action.
