import pkg from '../package.json' with { type: 'json' };

export const VERSION = pkg.version;
export { defineConfig, definePlugin, default as rollup } from './rollup/rollup';
export { default as watch } from './watch/watch-proxy';
