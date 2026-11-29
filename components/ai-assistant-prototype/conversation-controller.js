import { parseGenericIntent, responseForIntent } from './intent-parser.js';
import { getPrototypeTool } from './tool-registry.js';

/** Local in-memory controller. It deliberately has no network or data-store dependency. */
export function createConversationController({ parseIntent = parseGenericIntent, respond = responseForIntent } = {}) {
    let messages = [];
    return Object.freeze({
        async submit(text) {
            const intent = parseIntent(text);
            if (intent?.kind === 'generic' && !getPrototypeTool(intent.command)) {
                throw new Error('Unknown local prototype command.');
            }
            const response = respond(intent);
            const turn = Object.freeze({
                userText: String(text),
                assistantText: String(response),
                route: intent?.kind === 'generic' ? 'local-synthetic' : 'local-private'
            });
            messages = [...messages, turn];
            return turn;
        },
        listMessages() {
            return [...messages];
        },
        clear() {
            messages = [];
        }
    });
}
