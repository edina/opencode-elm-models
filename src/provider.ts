import { Integration, Model, Provider } from '@opencode/plugin';
import type { ProviderEditor } from '@opencode/plugin/promise/provider';

export const ELM_PROVIDER_ID = Provider.ID.make('elm');
export const ELM_PROVIDER_NAME = 'University of Edinburgh ELM';
export const ELM_API_BASE_URL = 'https://elm.edina.ac.uk/api/v1';
export const ELM_QWEN_MODEL_ID = Model.ID.make('Qwen/Qwen3.5-397B-A17B-FP8');
export const ELM_MISTRAL_MODEL_ID = Model.ID.make('mistralai/Mistral-Small-4-119B-2603');

export function registerElmProvider(editor: ProviderEditor): void {
  editor.add({
    info: {
      ...Provider.Info.empty(ELM_PROVIDER_ID),
      name: ELM_PROVIDER_NAME,
      integrationID: Integration.ID.make(ELM_PROVIDER_ID),
      package: '@opencode/ai/providers/openai-compatible',
      settings: { baseURL: ELM_API_BASE_URL },
    },
    models: [
      elmModel(ELM_QWEN_MODEL_ID, 'Qwen 3.5 397B'),
      elmModel(ELM_MISTRAL_MODEL_ID, 'Mistral 4 Small 119B'),
    ],
  });
}

function elmModel(id: Model.ID, name: string): Model.Info {
  return {
    ...Model.Info.default(ELM_PROVIDER_ID, id),
    name,
    // V2 replaces V1's interleaved.field with compatibility.reasoningField.
    compatibility: { reasoningField: 'reasoning' },
    capabilities: { tools: true, input: ['text', 'image'], output: ['text'] },
    limit: { context: 262144, output: 81920 },
  };
}
