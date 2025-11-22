import type { App, InjectionKey } from 'vue';
import type { FastFormPluginOptions, FastFormRegistry } from '@/types/fast-form';

export const FAST_FORM_REGISTRY_KEY: InjectionKey<FastFormRegistry> = Symbol('FAST_FORM_REGISTRY_KEY');

export const install = (app: App, options?: FastFormPluginOptions): void => {
  const types = options?.types ?? [];
  const registry: FastFormRegistry = { types };
  types.forEach(item => {
    app.component(item.key, item.component);
  });
  app.provide(FAST_FORM_REGISTRY_KEY, registry);
};

export default { install };