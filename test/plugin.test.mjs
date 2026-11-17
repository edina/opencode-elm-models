import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { Host } from '@opencode/plugin/host';

import plugin, { ElmModelsPlugin } from '../dist/index.js';
import {
  ELM_API_BASE_URL,
  ELM_PROVIDER_ID,
  ELM_QWEN_MODEL_ID,
  ELM_MISTRAL_MODEL_ID,
} from '../dist/provider.js';

async function setup() {
  const providers = [];
  const methods = [];
  const integration = { id: ELM_PROVIDER_ID, name: ELM_PROVIDER_ID };
  let providerTransform;
  let integrationTransform;
  await plugin.setup({
    provider: {
      async transform(callback) {
        providerTransform = callback;
        callback({ add: (entry) => providers.push(entry) });
      },
    },
    integration: {
      async transform(callback) {
        integrationTransform = callback;
        callback({
          update(id, update) {
            assert.equal(id, integration.id);
            update(integration);
          },
          method: { update: (entry) => methods.push(entry) },
        });
      },
    },
  });
  return { providers, methods, integration, providerTransform, integrationTransform };
}

test('default-exports a v2 plugin that registers provider and integration transforms', async () => {
  assert.equal(plugin, ElmModelsPlugin);
  assert.equal(plugin.id, 'opencode-elm-models');
  const { providers, methods, integration } = await setup();
  assert.equal(providers.length, 1);
  assert.equal(integration.name, 'University of Edinburgh ELM');
  assert.deepEqual(methods, [
    { integrationID: ELM_PROVIDER_ID, method: { type: 'key', label: 'ELM API key' } },
    { integrationID: ELM_PROVIDER_ID, method: { type: 'env', names: ['ELM_API_KEY'] } },
  ]);
});

test('OpenCode v2 resolves and loads the package server entrypoint', async () => {
  const directory = fileURLToPath(new URL('..', import.meta.url));
  const { server } = Host.resolve({ directory });
  assert.ok(server?.endsWith('/dist/index.js'));
  const loaded = await Host.load(server);
  assert.equal(loaded.default.id, 'opencode-elm-models');
  assert.equal(typeof loaded.default.setup, 'function');
});

test('registers both ELM models using the native v2 compatible runtime', async () => {
  const { providers: [{ info, models }] } = await setup();
  assert.equal(info.id, 'elm');
  assert.equal(info.name, 'University of Edinburgh ELM');
  assert.equal(info.integrationID, 'elm');
  assert.equal(info.activation, 'auto');
  assert.equal(info.package, '@opencode/ai/providers/openai-compatible');
  assert.deepEqual(info.settings, { baseURL: ELM_API_BASE_URL });
  assert.deepEqual(models.map(({ id, name }) => ({ id, name })), [
    { id: ELM_QWEN_MODEL_ID, name: 'Qwen 3.5 397B' },
    { id: ELM_MISTRAL_MODEL_ID, name: 'Mistral 4 Small 119B' },
  ]);
  for (const model of models) {
    assert.equal(model.providerID, 'elm');
    assert.equal(model.modelID, model.id);
    assert.equal(model.enabled, true);
    assert.deepEqual(model.compatibility, { reasoningField: 'reasoning' });
    assert.deepEqual(model.capabilities, { tools: true, input: ['text', 'image'], output: ['text'] });
    assert.deepEqual(model.limit, { context: 262144, output: 81920 });
    // Do not advertise unsupported reasoning-effort controls for the ELM endpoints.
    assert.deepEqual(model.variants, []);
  }
});

test('provider transforms replay with fresh defaults after an owned copy is edited', async () => {
  const { providers, providerTransform } = await setup();
  providers[0].info.settings.baseURL = 'http://localhost:8080/v1';
  providers[0].models[0].limit.context = 1000;
  providers[0].models[0].capabilities.input.push('audio');
  const replay = [];
  providerTransform({ add: (entry) => replay.push(entry) });
  assert.equal(replay[0].info.settings.baseURL, ELM_API_BASE_URL);
  assert.equal(replay[0].models[0].limit.context, 262144);
  assert.deepEqual(replay[0].models[0].capabilities.input, ['text', 'image']);
});
