# Privacy Boundary Test Report

## Boundary design

- Parser maps only fixed, generic example phrases. Other input gets a fixed `local-private` route and is not included in any external request.
- Conversation controller has no network, Firebase, or persistent-storage dependency.
- Registry includes only four read-only generic synthetic commands; no case/FIR tool and no write operation exists.
- OpenAI adapter is disabled. It has no network transport, key, URL, SDK, or retry path. Its optional typed payload validator rejects extra fields and unknown task codes.
- Firebase Auth is loaded only for the configured owner gate. The owner gate compares the current Auth email and performs no Firestore operation.

## Actual test evidence

- Unit tests: 5 passed, including a synthetic `FIR 22/26` canary, unknown-field rejection, disabled adapter rejection, and a mocked `fetch` counter that remained zero.
- Browser test: external origin requests were intercepted/blocked; observed non-local request list remained empty through generic and unknown-text conversations, including the offline test.
- No prompt, case text, or tool result was sent to an external AI service. No real record was loaded for any test.

The request guard covers browser traffic during the tested flows, and the fetch stub covers the adapter unit path. This is not a full production network audit or a claim about browser extensions, host instrumentation, or future code changes.
