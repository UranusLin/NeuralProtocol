import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  // csv-parse is an external dep — don't bundle it
  external: ['csv-parse', 'fs', 'path', 'url'],
});
