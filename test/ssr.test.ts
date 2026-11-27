// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('server-side rendering', () => {
  it('importing does not touch window or document', async () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    const main = await import('../src/index');
    const core = await import('../src/core');
    const langs = await import('../src/languages/index');
    expect(typeof main.createConsentBar).toBe('function');
    expect(typeof core.createConsentBar).toBe('function');
    expect(langs.allLanguages).toHaveLength(23);
  });

  it('createConsentBar() throws a clear error on the server', async () => {
    const { createConsentBar } = await import('../src/index');
    expect(() =>
      createConsentBar({
        purposes: [{ id: 'a', title: 'A', description: 'A' }],
        notice: { fiduciaryName: 'X', privacyPolicyUrl: '/p', contactEmail: 'x@example.in' },
      }),
    ).toThrow(/needs a browser and cannot run on the server/);
  });

  it('the built files import in Node', async () => {
    const esm = await import('../dist/index.js');
    expect(typeof esm.createConsentBar).toBe('function');
    const { createRequire } = await import('node:module');
    const require = createRequire(import.meta.url);
    const cjs = require('../dist/index.cjs');
    expect(typeof cjs.consentChecker).toBe('function');
    expect(require('../dist/languages/ur.cjs').ur.dir).toBe('rtl');
  });
});
