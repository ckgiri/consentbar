// @vitest-environment happy-dom
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import './helpers';

const pkgDir = resolve(__dirname, '..');
const file = resolve(pkgDir, 'dist/consentbar.global.js');

interface GlobalApi {
  init: (config: unknown) => { hasConsent(id: string): boolean; acceptAll(): unknown; destroy(): void };
  createConsentBar: unknown;
  consentChecker: unknown;
  allLanguages: unknown[];
}

beforeAll(() => {
  if (!existsSync(file)) execSync('npx tsup', { cwd: pkgDir, stdio: 'ignore' });
});

describe('CDN build (dist/consentbar.global.js)', () => {
  it('defines window.ConsentBar with init()', () => {
    const code = readFileSync(file, 'utf8');
    expect(code).not.toMatch(/\bimport\s*\(|\brequire\(/);
    // Load it with a <script> tag, like a page would. happy-dom runs scripts
    // with eval(), where a strict-mode top-level `var` stays local, so the
    // test copies it to window. A browser does this by itself (see the demo).
    const script = document.createElement('script');
    script.textContent = `${code}\nwindow.ConsentBar = ConsentBar;`;
    document.head.append(script);
    const api = (window as unknown as { ConsentBar: GlobalApi }).ConsentBar;
    expect(typeof api.init).toBe('function');
    expect(typeof api.createConsentBar).toBe('function');
    expect(typeof api.consentChecker).toBe('function');
    expect(api.allLanguages).toHaveLength(23);

    const bar = api.init({
      purposes: [
        { id: 'essential', title: 'Essential', description: 'Needed.', required: true },
        { id: 'analytics', title: 'Analytics', description: 'Visits.' },
      ],
      notice: { fiduciaryName: 'Example', privacyPolicyUrl: '/privacy', contactEmail: 'dpo@example.in' },
      language: 'en',
    });
    const host = document.querySelector('[data-consentbar]');
    expect(host?.shadowRoot?.querySelector('.cb-banner')).toBeTruthy();
    expect(bar.hasConsent('analytics')).toBe(false);
    bar.acceptAll();
    expect(bar.hasConsent('analytics')).toBe(true);
    bar.destroy();
  });

  it('keeps Indian scripts as UTF-8 text', () => {
    const code = readFileSync(file, 'utf8');
    expect(code).toContain('हिन्दी');
    expect(code).toContain('اردو');
  });
});
