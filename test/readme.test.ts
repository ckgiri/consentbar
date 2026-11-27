// @vitest-environment happy-dom
// Runs the README examples against the built files in dist/.
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import './helpers';
import { track } from './helpers';

const pkgDir = resolve(__dirname, '..');

beforeAll(() => {
  if (!existsSync(resolve(pkgDir, 'dist/index.js'))) execSync('npx tsup', { cwd: pkgDir, stdio: 'ignore' });
});

const notice = { fiduciaryName: 'Example Pvt Ltd', privacyPolicyUrl: '/privacy', contactEmail: 'grievance@example.in' };

describe('README examples (dist)', () => {
  it('quick start', async () => {
    const { createConsentBar } = await import('../dist/index.js');
    const bar = track(
      createConsentBar({
        purposes: [
          { id: 'essential', title: 'Essential', description: 'Keeps you signed in and protects your account.', required: true },
          { id: 'analytics', title: 'Analytics', description: 'Counts visits so we can improve the site.', dataItems: ['Pages visited', 'Device type'] },
        ],
        notice: { ...notice, privacyPolicyUrl: 'https://example.in/privacy', boardComplaintUrl: 'https://www.dpb.gov.in/' },
      }),
    );
    expect(bar.hasConsent('analytics')).toBe(false);
    const seen: Record<string, boolean>[] = [];
    bar.on('change', ({ consent }) => seen.push(consent.purposes));
    bar.acceptAll();
    expect(seen).toEqual([{ essential: true, analytics: true }]);
  });

  it('purposes with per-language texts', async () => {
    const { createConsentBar } = await import('../dist/index.js');
    const bar = track(
      createConsentBar({
        language: 'hi',
        purposes: [
          { id: 'essential', title: 'Essential', description: 'Keeps you signed in and protects your account.', required: true, dataItems: ['Session ID'] },
          {
            id: 'analytics',
            title: { en: 'Analytics', hi: 'विश्लेषण' },
            description: { en: 'Counts visits so we can improve the site.', hi: 'विज़िट गिनता है ताकि हम साइट को बेहतर बना सकें।' },
            dataItems: { en: ['Pages visited', 'Device type'], hi: ['देखे गए पेज', 'डिवाइस का प्रकार'] },
          },
          { id: 'marketing', title: 'Marketing', description: 'Shows offers based on what you looked at.' },
        ],
        notice,
      }),
    );
    bar.openPreferences();
    const root = document.querySelector('[data-consentbar]')!.shadowRoot!;
    expect(root.querySelector('[data-purpose="analytics"] h3')!.textContent).toBe('विश्लेषण');
    expect(root.querySelector('[data-purpose="analytics"] .cb-data')!.textContent).toContain('देखे गए पेज, डिवाइस का प्रकार');
    expect(root.querySelector('[data-purpose="marketing"] h3')!.textContent).toBe('Marketing');
  });

  it('core with imported languages, texts and an added language', async () => {
    const { createConsentBar } = await import('../dist/core.js');
    const { hi } = await import('../dist/languages/hi.js');
    const { ta } = await import('../dist/languages/ta.js');
    const purposes = [{ id: 'analytics', title: 'Analytics', description: 'Counts visits.' }];
    const bar = track(createConsentBar({ purposes, notice, languages: ['en', hi, ta], language: 'ta' }));
    expect(bar.getLanguage()).toBe('ta');
    bar.destroy();

    const main = await import('../dist/index.js');
    const bar2 = track(
      main.createConsentBar({
        purposes,
        notice,
        language: 'en',
        texts: { en: { acceptAll: 'Allow all', bannerTitle: 'Your data, your choice' }, hi: { acceptAll: 'सभी की अनुमति दें' } },
        languages: ['en', 'hi', { code: 'fr', name: 'Français', texts: { acceptAll: 'Tout accepter', rejectAll: 'Tout refuser' } }],
      }),
    );
    const root = () => document.querySelector('[data-consentbar]')!.shadowRoot!;
    expect(root().querySelector('[data-action="accept"]')!.textContent).toBe('Allow all');
    bar2.setLanguage('hi');
    expect(root().querySelector('[data-action="accept"]')!.textContent).toBe('सभी की अनुमति दें');
    bar2.setLanguage('fr');
    expect(root().querySelector('[data-action="reject"]')!.textContent).toBe('Tout refuser');
    expect(root().querySelector('[data-action="choose"]')!.textContent).toBe('Choose');
  });

  it('script gating, withdraw and the reload example', async () => {
    const { createConsentBar } = await import('../dist/index.js');
    document.body.innerHTML = `
      <script type="text/plain" data-consent="analytics">window.__gtag = 1</script>
      <iframe data-consent="marketing" data-src="https://www.youtube-nocookie.com/embed/VIDEO_ID" title="Video"></iframe>`;
    const bar = track(
      createConsentBar({
        language: 'en',
        purposes: [
          { id: 'analytics', title: 'Analytics', description: 'Counts visits.' },
          { id: 'marketing', title: 'Marketing', description: 'Offers.' },
        ],
        notice,
      }),
    );
    const reload = vi.fn();
    bar.on('withdraw', ({ purposes }) => {
      if (purposes.includes('analytics')) reload();
    });
    bar.acceptAll();
    expect((window as unknown as { __gtag?: number }).__gtag).toBe(1);
    expect(document.querySelector('iframe')!.getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/VIDEO_ID');
    bar.withdraw('marketing');
    expect(reload).not.toHaveBeenCalled();
    bar.withdraw();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(bar.getRecords().map((r) => r.action)).toEqual(['given', 'withdrawn', 'withdrawn']);
  });

  it('version, records, events and the DOM event', async () => {
    const { createConsentBar } = await import('../dist/index.js');
    const sent: string[] = [];
    Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: (url: string) => (sent.push(url), true) });
    const detail: unknown[] = [];
    const onDom = (event: Event) => detail.push((event as CustomEvent).detail.consent.purposes);
    document.addEventListener('consentbar:change', onDom);
    try {
      const bar = track(
        createConsentBar({
          language: 'hi',
          version: '2026-11',
          recordEndpoint: '/api/consent-records',
          purposes: [
            { id: 'essential', title: 'Essential', description: 'x', required: true },
            { id: 'analytics', title: 'Analytics', description: 'x' },
            { id: 'marketing', title: 'Marketing', description: 'x' },
          ],
          notice,
        }),
      );
      const record = bar.update({ analytics: true });
      expect(record).toMatchObject({ action: 'given', purposes: { essential: true, analytics: true, marketing: false }, noticeVersion: '2026-11', language: 'hi' });
      expect(sent).toEqual(['/api/consent-records']);
      expect(JSON.parse(bar.exportRecords())).toHaveLength(1);
      expect(detail).toEqual([{ essential: true, analytics: true, marketing: false }]);
    } finally {
      document.removeEventListener('consentbar:change', onDom);
      delete (navigator as unknown as Record<string, unknown>).sendBeacon;
    }
  });

  it('crumbjar-style checker', async () => {
    const { createConsentBar, consentChecker } = await import('../dist/index.js');
    let checker: ((purpose: string) => boolean) | null = null;
    const setConsentChecker = (fn: (purpose: string) => boolean) => (checker = fn);
    const setCookie = (_name: string, _value: string, opts: { purpose: string }) => checker!(opts.purpose);
    const bar = track(createConsentBar({ purposes: [{ id: 'analytics', title: 'A', description: 'B' }], notice, language: 'en' }));
    setConsentChecker(consentChecker(bar));
    expect(setCookie('_ga', 'GA1.1.123', { purpose: 'analytics' })).toBe(false);
    bar.acceptAll();
    expect(setCookie('_ga', 'GA1.1.123', { purpose: 'analytics' })).toBe(true);
  });

  it('cssVars and migration example', async () => {
    const { createConsentBar } = await import('../dist/index.js');
    const bar = track(
      createConsentBar({
        version: 2,
        purposes: [
          { id: 'necessary', title: 'Necessary', description: 'Needed for the site to work.', required: true },
          { id: 'analytics', title: 'Analytics', description: 'Counts visits.' },
        ],
        notice,
        language: 'en',
        position: 'bottom',
        theme: 'auto',
        cssVars: { '--consentbar-accent': '#0f766e', '--consentbar-radius': '6px', '--consentbar-font': 'Inter, system-ui, sans-serif' },
        texts: { en: { bannerTitle: 'We use cookies', choose: 'Manage' } },
      }),
    );
    const changes: string[][] = [];
    bar.on('change', ({ changed }) => changes.push(changed));
    expect(bar.hasConsent('analytics')).toBe(false);
    bar.openPreferences();
    expect(document.getElementById('consentbar')!.style.getPropertyValue('--consentbar-accent')).toBe('#0f766e');
    const root = document.querySelector('[data-consentbar]')!.shadowRoot!;
    expect(root.querySelector('[data-action="choose"]')!.textContent).toBe('Manage');
    bar.acceptAll();
    expect(changes).toEqual([['analytics']]);
    expect(bar.getConsent().noticeVersion).toBe('2');
  });
});
