import { readdirSync } from 'node:fs';
import { defineConfig } from 'tsup';

// One entry per language, so users can import only the languages they need.
const languageEntries = Object.fromEntries(
  readdirSync('src/languages')
    .filter((file) => file.endsWith('.ts'))
    .map((file) => [`languages/${file.replace(/\.ts$/, '')}`, `src/languages/${file}`]),
);

export default defineConfig([
  {
    entry: { index: 'src/index.ts', core: 'src/core.ts', server: 'src/server.ts', ...languageEntries },
    format: ['esm', 'cjs'],
    dts: true,
    clean: true,
    minify: true,
    target: 'es2020',
    // Keep Indian scripts as UTF-8 instead of \uXXXX escapes: much smaller files.
    esbuildOptions(options) {
      options.charset = 'utf8';
    },
  },
  {
    // Script-tag build for CDNs: dist/consentbar.global.js defines window.ConsentBar.
    entry: { consentbar: 'src/global.ts' },
    format: ['iife'],
    globalName: 'ConsentBar',
    dts: false,
    clean: false,
    minify: true,
    target: 'es2020',
    // Keep Indian scripts as UTF-8 instead of \uXXXX escapes: much smaller files.
    esbuildOptions(options) {
      options.charset = 'utf8';
    },
  },
]);
