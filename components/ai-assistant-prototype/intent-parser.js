const COMMANDS = new Map([
    ['help', 'help'],
    ['what can you do', 'help'],
    ['what can you do?', 'help'],
    ['show example commands', 'help'],
    ['privacy', 'privacy'],
    ['show privacy status', 'privacy'],
    ['privacy status', 'privacy'],
    ['accessibility tips', 'accessibility'],
    ['show accessibility tips', 'accessibility'],
    ['keyboard shortcuts', 'accessibility'],
    ['how does this prototype work', 'prototype'],
    ['how does this prototype work?', 'prototype']
]);

export function normalizeGenericCommand(value) {
    return String(value ?? '')
        .normalize('NFKC')
        .trim()
        .replace(/\s+/g, ' ')
        .toLocaleLowerCase('en');
}

/** Parse only fixed generic prototype commands. Never extracts case identifiers or entities. */
export function parseGenericIntent(value) {
    const normalized = normalizeGenericCommand(value);
    const command = COMMANDS.get(normalized);
    return command
        ? Object.freeze({ kind: 'generic', command })
        : Object.freeze({ kind: 'local-private', command: 'unsupported' });
}

export const GENERIC_HELP_TEXT = 'I can show example commands, explain this prototype privacy boundary, or share keyboard accessibility tips. This preview does not search cases or execute case actions.';

export function responseForIntent(intent) {
    switch (intent?.command) {
        case 'help':
            return GENERIC_HELP_TEXT;
        case 'privacy':
            return 'This synthetic prototype keeps conversation state in this tab only. It has no FIR data source, no case tools, and no external AI transport.';
        case 'accessibility':
            return 'Use Tab and Shift+Tab to move between controls, Enter to send a command, Escape to close the panel, and the Clear conversation button to reset this local session.';
        case 'prototype':
            return 'The prototype uses a small deterministic parser and synthetic responses. Real case access, writes, voice and external AI calls are not connected.';
        default:
            return 'This prototype supports only the generic suggestions shown here. Your message stayed in this tab and was not sent to an external service.';
    }
}
