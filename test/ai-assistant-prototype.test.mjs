import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGenericIntent, responseForIntent } from '../components/ai-assistant-prototype/intent-parser.js';
import { createConversationController } from '../components/ai-assistant-prototype/conversation-controller.js';
import { PROTOTYPE_TOOL_REGISTRY } from '../components/ai-assistant-prototype/tool-registry.js';
import { createGenericOpenAIAdapter, validateGenericPlannerPayload } from '../components/ai-assistant-prototype/generic-openai-adapter.js';
import { isOwnerAccount } from '../components/ai-assistant-prototype/owner-access.js';

test('parser permits only fixed generic example commands', () => {
  assert.deepEqual(parseGenericIntent('  WHAT   CAN YOU DO? '), { kind: 'generic', command: 'help' });
  assert.deepEqual(parseGenericIntent('Show privacy status'), { kind: 'generic', command: 'privacy' });
  const privateIntent = parseGenericIntent('Find FIR 22/26');
  assert.deepEqual(privateIntent, { kind: 'local-private', command: 'unsupported' });
  assert.equal(JSON.stringify(privateIntent).includes('22/26'), false);
});

test('conversation stays local, returns safe unsupported response, and clear removes turns', async () => {
  const controller = createConversationController();
  const turn = await controller.submit('Find FIR 22/26');
  assert.equal(turn.route, 'local-private');
  assert.match(turn.assistantText, /stayed in this tab/);
  assert.equal(controller.listMessages().length, 1);
  controller.clear();
  assert.deepEqual(controller.listMessages(), []);
});

test('registry contains only read-only generic synthetic tools', () => {
  assert.deepEqual(Object.keys(PROTOTYPE_TOOL_REGISTRY).sort(), ['accessibility', 'help', 'privacy', 'prototype']);
  for (const item of Object.values(PROTOTYPE_TOOL_REGISTRY)) {
    assert.equal(item.dataClass, 'public-generic');
    assert.equal(item.execution, 'local-synthetic');
    assert.equal(item.writesEnabled, false);
  }
});

test('generic OpenAI adapter has no egress and rejects conversational payloads', async () => {
  let fetchCalls = 0;
  const priorFetch = globalThis.fetch;
  globalThis.fetch = async () => { fetchCalls++; throw new Error('unexpected egress'); };
  try {
    const adapter = createGenericOpenAIAdapter();
    assert.equal(adapter.enabled, false);
    await assert.rejects(adapter.request({ taskCode: 'generic-app-help', schemaVersion: 1 }), /disabled/);
    assert.deepEqual(validateGenericPlannerPayload({ taskCode: 'generic-app-help', schemaVersion: 1 }), {
      ok: true, value: { taskCode: 'generic-app-help', schemaVersion: 1 }
    });
    assert.deepEqual(validateGenericPlannerPayload({ taskCode: 'generic-app-help', schemaVersion: 1, userText: 'Find FIR 22/26' }), { ok: false, reason: 'unexpected-field' });
    assert.deepEqual(validateGenericPlannerPayload({ taskCode: 'case-search', schemaVersion: 1 }), { ok: false, reason: 'task-not-allowlisted' });
    assert.equal(fetchCalls, 0);
  } finally {
    globalThis.fetch = priorFetch;
  }
});

test('owner UI gate compares authenticated email case-insensitively and fails closed', () => {
  assert.equal(isOwnerAccount({ email: 'sknarwal03@gmail.com' }, 'SKNARWAL03@GMAIL.COM'), true);
  assert.equal(isOwnerAccount({ email: 'other@example.test' }, 'sknarwal03@gmail.com'), false);
  assert.equal(isOwnerAccount(null, 'sknarwal03@gmail.com'), false);
  assert.equal(isOwnerAccount({ email: 'sknarwal03@gmail.com' }, ''), false);
});
