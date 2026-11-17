import { Plugin } from '@opencode/plugin';

import { ELM_PROVIDER_ID, ELM_PROVIDER_NAME, registerElmProvider } from './provider.js';

export const ElmModelsPlugin = Plugin.define({
  id: 'opencode-elm-models',
  async setup(ctx) {
    await ctx.provider.transform(registerElmProvider);
    await ctx.integration.transform((editor) => {
      editor.update(ELM_PROVIDER_ID, (integration) => {
        integration.name = ELM_PROVIDER_NAME;
      });
      editor.method.update({
        integrationID: ELM_PROVIDER_ID,
        method: { type: 'key', label: 'ELM API key' },
      });
      editor.method.update({
        integrationID: ELM_PROVIDER_ID,
        method: { type: 'env', names: ['ELM_API_KEY'] },
      });
    });
  },
});

export default ElmModelsPlugin;
