import type { Component } from 'vue';

export interface FastFormCustomType {
  key: string;
  name: string;
  component: Component;
}

export interface FastFormRegistry {
  types: ReadonlyArray<FastFormCustomType>;
}

export interface FastFormPluginOptions {
  types?: ReadonlyArray<FastFormCustomType>;
}