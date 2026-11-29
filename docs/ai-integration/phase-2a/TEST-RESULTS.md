# Test Results

| Check | Result | Notes |
|---|---|---|
| `npm run build` | Passed | Vite built the app and the prototype entry. Vite emitted its existing advisory about chunks larger than 500 kB. |
| `node --test test/ai-assistant-prototype.test.mjs` | Passed, 5/5 | Synthetic parser, controller, registry, adapter egress, owner email gate. |
| `npx playwright test --config=playwright.ai-prototype.config.js` | Passed, 3/3 | Desktop interaction/privacy, mobile/offline/axe, 17 static existing routes. |
| `npm test` | Failed, 59 passed / 1 failed | Existing `test/fir-statusmap.test.mjs` assertion “statusmap cells, legend, counters, and popup share the approved CSS color tokens” expected `#5B8DEF`, received `undefined` at line 60. No statusmap files were changed in this task. |
| Lint | Not available | `package.json` has no lint script and ESLint is not installed. `node --check` passed for the new bootstrap and owner-access modules. |

The first browser run exposed that a completed local response status was cleared immediately. The UI status handling was corrected and the complete browser suite then passed.
