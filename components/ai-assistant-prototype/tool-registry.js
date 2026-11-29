/** @typedef {'local-synthetic'} PrototypeExecution */

/**
 * Typed, closed registry for generic prototype commands. This registry is not
 * connected to Firebase, case data, external AI, or write operations.
 */
export const PROTOTYPE_TOOL_REGISTRY = Object.freeze({
    help: Object.freeze({
        description: 'Show generic assistant capabilities.',
        input: Object.freeze({ type: 'empty' }),
        output: Object.freeze({ type: 'generic-text' }),
        dataClass: 'public-generic',
        execution: /** @type {PrototypeExecution} */ ('local-synthetic'),
        writesEnabled: false
    }),
    privacy: Object.freeze({
        description: 'Explain the prototype privacy boundary.',
        input: Object.freeze({ type: 'empty' }),
        output: Object.freeze({ type: 'generic-text' }),
        dataClass: 'public-generic',
        execution: /** @type {PrototypeExecution} */ ('local-synthetic'),
        writesEnabled: false
    }),
    accessibility: Object.freeze({
        description: 'Show keyboard-accessibility tips.',
        input: Object.freeze({ type: 'empty' }),
        output: Object.freeze({ type: 'generic-text' }),
        dataClass: 'public-generic',
        execution: /** @type {PrototypeExecution} */ ('local-synthetic'),
        writesEnabled: false
    }),
    prototype: Object.freeze({
        description: 'Explain the isolated synthetic prototype.',
        input: Object.freeze({ type: 'empty' }),
        output: Object.freeze({ type: 'generic-text' }),
        dataClass: 'public-generic',
        execution: /** @type {PrototypeExecution} */ ('local-synthetic'),
        writesEnabled: false
    })
});

export function getPrototypeTool(command) {
    return Object.hasOwn(PROTOTYPE_TOOL_REGISTRY, command)
        ? PROTOTYPE_TOOL_REGISTRY[command]
        : null;
}
