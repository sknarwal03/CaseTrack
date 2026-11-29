# UI/UX Verification

## Implemented states

- Desktop: fixed floating launcher; right-side dialog panel with backdrop.
- Mobile (640px and below): panel fills the viewport, with safe-area padding and a full-screen conversation.
- Conversation: empty state, fixed generic suggestions, user/assistant messages, local loading status, error banner, offline banner, and clear action.
- Keyboard/accessibility: semantic dialog, labelled textarea/buttons, live status and conversation log, focus to composer on open, focus return on close, Escape close, Tab/Shift+Tab wrap, visible focus ring, and reduced-motion support.

## Actual browser checks

Chromium Playwright results on synthetic data:

- Desktop open, generic command, unsupported private-looking text, local response, clear, Escape close, and focus return: passed.
- Browser external-request guard during the prototype flow: zero non-local requests.
- Mobile at 390×844: assistant panel measured 390×844 at viewport origin; offline state and local command interaction passed.
- axe-core scan of the open mobile dialog: zero violations.
- Static HTML smoke check for 17 existing CaseTrack routes: all returned HTTP 200.

These checks do not validate assistive technology on physical devices, all browsers, or production authentication. Authenticated owner access was not browser-tested because no signed-in owner session was available; the email comparison and fail-closed cases are unit-tested.
