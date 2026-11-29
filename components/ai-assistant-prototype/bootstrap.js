import { createConversationController } from './conversation-controller.js';
import { createGenericOpenAIAdapter } from './generic-openai-adapter.js';

const elements = Object.fromEntries([
    'prototypeStage', 'prototypeGate', 'gateTitle', 'gateMessage', 'gateLoginLink',
    'aiLauncher', 'aiAssistantPanel', 'aiPanelBackdrop', 'closeAssistant',
    'clearConversation', 'assistantMessages', 'emptyState', 'assistantForm',
    'assistantInput', 'sendMessage', 'assistantStatus', 'offlineBanner', 'assistantError'
].map(id => [id, document.getElementById(id)]));

const controller = createConversationController();
const genericAdapter = createGenericOpenAIAdapter();
let loading = false;
let returnFocus = null;

function showGate(title, message, canSignIn = false) {
    elements.gateTitle.textContent = title;
    elements.gateMessage.textContent = message;
    elements.gateLoginLink.hidden = !canSignIn;
    elements.prototypeGate.hidden = false;
    elements.prototypeStage.hidden = true;
}

async function authorizePrototype() {
    const params = new URLSearchParams(location.search);
    const syntheticDemo = import.meta.env.DEV && params.get('syntheticDemo') === '1';
    if (syntheticDemo) {
        elements.prototypeGate.hidden = true;
        elements.prototypeStage.hidden = false;
        elements.prototypeStage.dataset.accessMode = 'synthetic-dev';
        return true;
    }

    const ownerEmail = import.meta.env.VITE_CASETRACK_AI_PROTOTYPE_OWNER_EMAIL || '';
    if (!ownerEmail.trim()) {
        showGate('Prototype access is locked', 'Owner access is not configured for this build. No case data or assistant tools are available.');
        return false;
    }

    showGate('Checking prototype access', 'Verifying the authorized owner account. No case data is loaded.');
    const { waitForOwnerAuth } = await import('./owner-access.js');
    if (!await waitForOwnerAuth(ownerEmail)) {
        showGate('Owner access required', 'Sign in with the authorized owner account, then reopen this prototype. No case data is loaded.', true);
        return false;
    }
    elements.prototypeGate.hidden = true;
    elements.prototypeStage.hidden = false;
    elements.prototypeStage.dataset.accessMode = 'owner-auth';
    return true;
}

function updateOfflineState() {
    elements.offlineBanner.hidden = navigator.onLine;
}

function setLoading(value) {
    loading = value;
    elements.sendMessage.disabled = value || !elements.assistantInput.value.trim();
    elements.assistantInput.disabled = value;
    if (value) elements.assistantStatus.textContent = 'Working locally.';
    elements.assistantError.hidden = true;
}

function appendMessage(text, kind) {
    const message = document.createElement('article');
    message.className = `ai-message ai-message-${kind}`;
    message.setAttribute('aria-label', kind === 'user' ? 'Your message' : 'Assistant response');
    const bubble = document.createElement('p');
    bubble.textContent = text;
    message.append(bubble);
    elements.assistantMessages.append(message);
    message.scrollIntoView({ block: 'nearest' });
}

function renderTurn(turn) {
    elements.emptyState.hidden = true;
    appendMessage(turn.userText, 'user');
    appendMessage(turn.assistantText, 'assistant');
}

async function submitMessage(text) {
    const value = String(text || '').trim();
    if (!value || loading || genericAdapter.enabled) return;
    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 90));
    try {
        const turn = await controller.submit(value);
        renderTurn(turn);
        elements.assistantInput.value = '';
        elements.assistantInput.style.height = '';
        elements.assistantStatus.textContent = 'Local response ready.';
    } catch {
        elements.assistantError.hidden = false;
        elements.assistantStatus.textContent = 'Local prototype error.';
    } finally {
        setLoading(false);
        elements.assistantInput.focus();
    }
}

function openAssistant() {
    returnFocus = document.activeElement;
    elements.aiAssistantPanel.hidden = false;
    elements.aiPanelBackdrop.hidden = false;
    elements.aiLauncher.setAttribute('aria-expanded', 'true');
    elements.prototypeStage.inert = true;
    document.body.classList.add('ai-assistant-open');
    elements.assistantInput.focus();
}

function closeAssistant() {
    elements.aiAssistantPanel.hidden = true;
    elements.aiPanelBackdrop.hidden = true;
    elements.aiLauncher.setAttribute('aria-expanded', 'false');
    elements.prototypeStage.inert = false;
    document.body.classList.remove('ai-assistant-open');
    if (returnFocus instanceof HTMLElement) returnFocus.focus();
}

function clearConversation() {
    controller.clear();
    elements.assistantMessages.querySelectorAll('.ai-message').forEach(message => message.remove());
    elements.emptyState.hidden = false;
    elements.assistantError.hidden = true;
    elements.assistantStatus.textContent = 'Conversation cleared from this tab.';
    elements.assistantInput.value = '';
    elements.assistantInput.focus();
}

elements.aiLauncher.addEventListener('click', openAssistant);
elements.closeAssistant.addEventListener('click', closeAssistant);
elements.aiPanelBackdrop.addEventListener('click', closeAssistant);
elements.clearConversation.addEventListener('click', clearConversation);
elements.assistantInput.addEventListener('input', () => {
    elements.assistantInput.style.height = 'auto';
    elements.assistantInput.style.height = `${Math.min(elements.assistantInput.scrollHeight, 112)}px`;
    elements.sendMessage.disabled = loading || !elements.assistantInput.value.trim();
});
elements.assistantForm.addEventListener('submit', event => {
    event.preventDefault();
    void submitMessage(elements.assistantInput.value);
});
elements.assistantMessages.addEventListener('click', event => {
    const suggestion = event.target.closest('[data-command]');
    if (suggestion) void submitMessage(suggestion.dataset.command);
});
document.addEventListener('keydown', event => {
    if (elements.aiAssistantPanel.hidden) return;
    if (event.key === 'Escape') {
        event.preventDefault();
        closeAssistant();
        return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...elements.aiAssistantPanel.querySelectorAll('button:not([disabled]), textarea:not([disabled]), a[href]')]
        .filter(node => !node.hidden);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
    }
});

window.addEventListener('online', updateOfflineState);
window.addEventListener('offline', updateOfflineState);
updateOfflineState();
void authorizePrototype();
