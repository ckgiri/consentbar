// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { consentChecker, createConsentBar, hi, type ConsentRecord } from '../src/index';
import { $, $$, NOTICE, banner, dialog, makeConfig, overlay, shadow, track } from './helpers';

const create = (extra = {}) => track(createConsentBar(makeConfig(extra)));

describe('rendering', () => {
  it('renders the banner in a shadow root with a labelled region', () => {
    create();
    const host = document.querySelector('[data-consentbar]');
    expect(host?.shadowRoot).toBeTruthy();
    expect(shadow().querySelectorAll('style')).toHaveLength(1);
    const b = banner();
    expect(b.hidden).toBe(false);
    expect(b.getAttribute('role')).toBe('region');
    const labelId = b.getAttribute('aria-labelledby');
    expect(shadow().getElementById(labelId!)?.textContent).toBe('Your privacy choices');
  });

  it('shows three buttons with the same class and size', () => {
    create();
    const buttons = $$('.cb-banner .cb-actions > button');
    expect(buttons.map((b) => b.textContent)).toEqual(['Accept all', 'Reject all', 'Choose']);
    expect(new Set(buttons.map((b) => b.className))).toEqual(new Set(['cb-btn']));
    expect(buttons.every((b) => b.getAttribute('style') === null)).toBe(true);
  });

  it('shows the privacy policy link in the banner', () => {
    create();
    const link = $('.cb-banner a') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe(NOTICE.privacyPolicyUrl);
  });

  it('does not show the banner when autoShow is false', () => {
    create({ autoShow: false });
    expect(banner().hidden).toBe(true);
  });

  it('uses the position and theme options', () => {
    create({ position: 'top', theme: 'dark' });
    expect(banner().getAttribute('data-position')).toBe('top');
    expect($('.cb-root').getAttribute('data-theme')).toBe('dark');
  });

  it('sets cssVars on the host element', () => {
    create({ cssVars: { '--consentbar-accent': '#007a5a' } });
    const host = document.querySelector<HTMLElement>('[data-consentbar]')!;
    expect(host.style.getPropertyValue('--consentbar-accent')).toBe('#007a5a');
  });

  it('falls back to a prefixed class when attachShadow is missing', () => {
    const original = HTMLElement.prototype.attachShadow;
    // @ts-expect-error remove for this test
    HTMLElement.prototype.attachShadow = undefined;
    try {
      create();
      const host = document.querySelector('[data-consentbar]')!;
      expect(host.shadowRoot).toBeNull();
      expect(host.classList.contains('consentbar-host')).toBe(true);
      expect(host.querySelector('.cb-root .cb-banner')).toBeTruthy();
      expect(document.getElementById('consentbar-style')).toBeTruthy();
    } finally {
      HTMLElement.prototype.attachShadow = original;
    }
  });

  it('validates the config', () => {
    expect(() => createConsentBar({} as never)).toThrow(/purposes/);
    expect(() => createConsentBar(makeConfig({ purposes: [{ id: 'a b', title: 'x', description: 'y' }] }))).toThrow(/id/);
    expect(() =>
      createConsentBar(makeConfig({ purposes: [{ id: 'a', title: 'x', description: 'y' }, { id: 'a', title: 'x', description: 'y' }] })),
    ).toThrow(/twice/);
    expect(() => createConsentBar({ ...makeConfig(), notice: { ...NOTICE, contactEmail: '' } })).toThrow(/contactEmail/);
    expect(() => createConsentBar(makeConfig({ languages: ['xx'] }))).toThrow(/unknown language/);
  });
});

describe('choices', () => {
  it('Accept all gives consent to every purpose and hides the banner', () => {
    const bar = create();
    expect(bar.hasConsent('analytics')).toBe(false);
    $('.cb-banner [data-action="accept"]').click();
    expect(bar.getConsent()).toMatchObject({ decided: true, purposes: { essential: true, analytics: true, marketing: true } });
    expect(banner().hidden).toBe(true);
    expect($('.cb-float').hidden).toBe(false);
  });

  it('Reject all keeps only required purposes', () => {
    const bar = create();
    $('.cb-banner [data-action="reject"]').click();
    expect(bar.getConsent().purposes).toEqual({ essential: true, analytics: false, marketing: false });
    expect(bar.getConsent().decided).toBe(true);
    expect(bar.getRecords()[0]?.action).toBe('rejected');
  });

  it('Choose opens the panel; switches and Save store the choice', () => {
    const bar = create();
    $('.cb-banner [data-action="choose"]').click();
    expect(overlay().hidden).toBe(false);
    const sw = $('.cb-switch[data-purpose="analytics"]');
    expect(sw.getAttribute('role')).toBe('switch');
    expect(sw.getAttribute('aria-checked')).toBe('false');
    sw.click();
    expect(sw.getAttribute('aria-checked')).toBe('true');
    $('[data-action="save"]').click();
    expect(overlay().hidden).toBe(true);
    expect(bar.getConsent().purposes).toEqual({ essential: true, analytics: true, marketing: false });
    expect(bar.getRecords().at(-1)?.action).toBe('given');
  });

  it('shows required purposes as always on and they cannot be switched off', () => {
    const bar = create();
    bar.openPreferences();
    const sw = $('.cb-switch[data-purpose="essential"]');
    expect(sw.getAttribute('aria-checked')).toBe('true');
    expect(sw.getAttribute('aria-disabled')).toBe('true');
    expect($('.cb-purpose[data-purpose="essential"] .cb-always').textContent).toBe('Always on');
    sw.click();
    expect(sw.getAttribute('aria-checked')).toBe('true');
    bar.update({ essential: false });
    expect(bar.hasConsent('essential')).toBe(true);
    bar.withdraw('essential');
    expect(bar.hasConsent('essential')).toBe(true);
    bar.rejectAll();
    expect(bar.hasConsent('essential')).toBe(true);
  });

  it('shows data items and the notice details in the panel', () => {
    const bar = create();
    bar.openPreferences();
    expect($('.cb-purpose[data-purpose="analytics"] .cb-data').textContent).toBe('Data used: Pages visited, Device type');
    const notice = $('.cb-notice').textContent!;
    expect(notice).toContain('Example Pvt Ltd');
    expect(notice).toContain('grievance@example.in');
    expect(notice).toContain('switch off a purpose');
    const hrefs = $$('.cb-notice a').map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['mailto:grievance@example.in', NOTICE.privacyPolicyUrl, NOTICE.boardComplaintUrl]);
  });

  it('the panel also has Reject all, Accept all and Save with the same class', () => {
    const bar = create();
    bar.openPreferences();
    const buttons = $$('.cb-dialog-foot button');
    expect(buttons.map((b) => b.getAttribute('data-action'))).toEqual(['reject', 'accept', 'save']);
    expect(new Set(buttons.map((b) => b.className)).size).toBe(1);
  });

  it('update() changes some purposes and rejects unknown ids', () => {
    const bar = create();
    bar.update({ marketing: true });
    expect(bar.getConsent().purposes).toEqual({ essential: true, analytics: false, marketing: true });
    expect(() => bar.update({ nope: true })).toThrow(/unknown purpose/);
  });

  it('labels each action in the records', () => {
    const bar = create();
    bar.acceptAll();
    bar.update({ analytics: false });
    bar.update({ analytics: true, marketing: false });
    bar.withdraw();
    bar.rejectAll();
    expect(bar.getRecords().map((r) => r.action)).toEqual(['given', 'withdrawn', 'updated', 'withdrawn', 'rejected']);
  });
});

describe('withdraw', () => {
  it('withdraws one purpose or every optional purpose and fires the withdraw event', () => {
    const bar = create();
    const withdrawn: string[][] = [];
    bar.on('withdraw', (e) => withdrawn.push(e.purposes));
    bar.acceptAll();
    bar.withdraw('analytics');
    expect(bar.hasConsent('analytics')).toBe(false);
    expect(bar.hasConsent('marketing')).toBe(true);
    bar.withdraw();
    expect(bar.hasConsent('marketing')).toBe(false);
    expect(withdrawn).toEqual([['analytics'], ['marketing']]);
    expect(() => bar.withdraw('nope')).toThrow(/unknown purpose/);
  });

  it('the floating button reopens the panel with the saved choice', () => {
    const bar = create();
    bar.acceptAll();
    const float = $('.cb-float');
    expect(float.getAttribute('aria-label')).toBe('Privacy choices');
    float.click();
    expect(overlay().hidden).toBe(false);
    expect($('.cb-switch[data-purpose="analytics"]').getAttribute('aria-checked')).toBe('true');
    $('.cb-switch[data-purpose="analytics"]').click();
    $('[data-action="save"]').click();
    expect(bar.hasConsent('analytics')).toBe(false);
    expect(bar.getRecords().at(-1)?.action).toBe('withdrawn');
  });

  it('can turn off or move the floating button', () => {
    let bar = create({ floatingButton: false });
    bar.acceptAll();
    expect($('.cb-float').hidden).toBe(true);
    bar.destroy();
    bar = create({ floatingButton: 'right' });
    expect($('.cb-float').getAttribute('data-side')).toBe('right');
  });
});

describe('re-prompting', () => {
  it('asks again when the notice version changes', () => {
    let bar = create({ version: '1' });
    bar.acceptAll();
    bar.destroy();
    bar = create({ version: '1' });
    expect(bar.getConsent().decided).toBe(true);
    expect(banner().hidden).toBe(true);
    bar.destroy();
    bar = create({ version: '2' });
    expect(bar.getConsent().decided).toBe(false);
    expect(bar.hasConsent('analytics')).toBe(false);
    expect(banner().hidden).toBe(false);
  });

  it('asks again after expiresAfterDays', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
      let bar = create({ storage: 'localStorage', expiresAfterDays: 30 });
      bar.acceptAll();
      bar.destroy();
      vi.setSystemTime(new Date('2026-01-30T00:00:00Z'));
      bar = create({ storage: 'localStorage', expiresAfterDays: 30 });
      expect(bar.getConsent().decided).toBe(true);
      bar.destroy();
      vi.setSystemTime(new Date('2026-02-01T00:00:00Z'));
      bar = create({ storage: 'localStorage', expiresAfterDays: 30 });
      expect(bar.getConsent().decided).toBe(false);
      expect(banner().hidden).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('defaults to 365 days', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
      let bar = create({ storage: 'localStorage' });
      bar.acceptAll();
      bar.destroy();
      vi.setSystemTime(new Date('2026-12-31T00:00:00Z'));
      bar = create({ storage: 'localStorage' });
      expect(bar.getConsent().decided).toBe(true);
      bar.destroy();
      vi.setSystemTime(new Date('2027-01-02T00:00:00Z'));
      bar = create({ storage: 'localStorage' });
      expect(bar.getConsent().decided).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('asks again when a new purpose is added', () => {
    let bar = create();
    bar.acceptAll();
    bar.destroy();
    const config = makeConfig();
    bar = track(createConsentBar({ ...config, purposes: [...config.purposes, { id: 'ads', title: 'Ads', description: 'Ads.' }] }));
    expect(bar.getConsent().decided).toBe(false);
  });

  it('reset() forgets the choice and shows the banner', () => {
    const bar = create();
    bar.acceptAll();
    bar.reset();
    expect(bar.getConsent().decided).toBe(false);
    expect(banner().hidden).toBe(false);
    expect(bar.getRecords()).toHaveLength(1);
  });
});

describe('storage', () => {
  it('writes a cookie named consentbar with SameSite=Lax, Path=/ and 365 days', () => {
    const writes: string[] = [];
    const desc = cookieDescriptor();
    Object.defineProperty(document, 'cookie', {
      configurable: true,
      get: () => desc.get!.call(document),
      set: (v: string) => {
        writes.push(v);
        desc.set!.call(document, v);
      },
    });
    try {
      const bar = create();
      bar.acceptAll();
      const write = writes.find((w) => w.startsWith('consentbar='))!;
      expect(write).toContain('; Max-Age=31536000; Path=/; SameSite=Lax');
      expect(write).not.toContain('Secure'); // the test page is http
      const value = JSON.parse(decodeURIComponent(write.slice('consentbar='.length).split(';')[0]!));
      expect(value).toMatchObject({ v: '1', p: { analytics: true, marketing: true }, l: 'en' });
      expect(document.cookie).toContain('consentbar=');
    } finally {
      delete (document as unknown as Record<string, unknown>).cookie;
    }
  });

  it('uses cookieName and cookieDomain', () => {
    const writes: string[] = [];
    const desc = cookieDescriptor();
    Object.defineProperty(document, 'cookie', {
      configurable: true,
      get: () => desc.get!.call(document),
      set: (v: string) => {
        writes.push(v);
        desc.set!.call(document, v);
      },
    });
    try {
      create({ cookieName: 'my_consent', cookieDomain: 'example.in' }).rejectAll();
      expect(writes.some((w) => w.startsWith('my_consent=') && w.endsWith('; Domain=example.in'))).toBe(true);
    } finally {
      delete (document as unknown as Record<string, unknown>).cookie;
    }
  });

  it('keeps the choice in localStorage when asked', () => {
    const bar = create({ storage: 'localStorage' });
    bar.update({ analytics: true });
    expect(document.cookie).not.toContain('consentbar=');
    const saved = JSON.parse(localStorage.getItem('consentbar')!);
    expect(saved.p).toEqual({ analytics: true, marketing: false });
  });

  it('reads a saved cookie on the next page load', () => {
    let bar = create();
    bar.update({ marketing: true });
    bar.destroy();
    bar = create();
    expect(bar.hasConsent('marketing')).toBe(true);
    expect(bar.hasConsent('analytics')).toBe(false);
  });

  it('ignores a broken saved value', () => {
    document.cookie = 'consentbar=%7Bbroken; Path=/';
    const bar = create();
    expect(bar.getConsent().decided).toBe(false);
  });
});

describe('script and iframe gating', () => {
  it('runs blocked inline scripts only after consent', () => {
    const w = window as unknown as { __ran?: number };
    w.__ran = 0;
    document.body.innerHTML = `
      <script type="text/plain" data-consent="analytics">window.__ran = (window.__ran || 0) + 1</script>
      <script type="text/plain" data-consent="analytics marketing">window.__both = true</script>`;
    const bar = create();
    expect(w.__ran).toBe(0);
    expect(document.querySelectorAll('script[type="text/plain"]')).toHaveLength(2);
    bar.update({ analytics: true });
    expect(w.__ran).toBe(1);
    expect(document.querySelectorAll('script[type="text/plain"]')).toHaveLength(1);
    bar.update({ marketing: true });
    expect((window as unknown as { __both?: boolean }).__both).toBe(true);
    // Running again does not run the script twice.
    bar.acceptAll();
    expect(w.__ran).toBe(1);
  });

  it('activates scripts with src and keeps other attributes', () => {
    document.body.innerHTML = '<script type="text/plain" data-type="module" data-consent="analytics" src="https://cdn.example.com/a.js" id="ga"></script>';
    const bar = create();
    expect(document.getElementById('ga')!.getAttribute('type')).toBe('text/plain');
    bar.acceptAll();
    const script = document.getElementById('ga') as HTMLScriptElement;
    expect(script.getAttribute('type')).toBe('module');
    expect(script.getAttribute('src')).toBe('https://cdn.example.com/a.js');
    expect(script.hasAttribute('data-consent-activated')).toBe(true);
  });

  it('activates scripts that already have consent on page load', () => {
    create().acceptAll();
    clearBody();
    document.body.innerHTML = '<script type="text/plain" data-consent="analytics" id="s">window.__onload = 1</script>';
    create();
    expect((window as unknown as { __onload?: number }).__onload).toBe(1);
  });

  it('sets the src of iframes with data-src after consent', () => {
    document.body.innerHTML = '<iframe data-consent="marketing" data-src="https://www.youtube-nocookie.com/embed/x" id="v"></iframe>';
    const bar = create();
    const frame = document.getElementById('v')!;
    expect(frame.hasAttribute('src')).toBe(false);
    bar.update({ marketing: true });
    expect(frame.getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/x');
    expect(frame.hasAttribute('data-src')).toBe(false);
  });

  it('does nothing with gateScripts: false', () => {
    document.body.innerHTML = '<iframe data-consent="marketing" data-src="https://example.com/x" id="v"></iframe>';
    create({ gateScripts: false }).acceptAll();
    expect(document.getElementById('v')!.hasAttribute('src')).toBe(false);
  });
});

function cookieDescriptor(): PropertyDescriptor {
  let proto: object | null = Object.getPrototypeOf(document);
  while (proto) {
    const desc = Object.getOwnPropertyDescriptor(proto, 'cookie');
    if (desc) return desc;
    proto = Object.getPrototypeOf(proto);
  }
  throw new Error('no cookie property');
}

function clearBody(): void {
  // Keep cookies, drop the old bar from the page.
  document.querySelectorAll('[data-consentbar]').forEach((el) => el.remove());
}

describe('consent records', () => {
  it('creates a record for each event', () => {
    const bar = create();
    const record = bar.acceptAll();
    expect(record.recordId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(new Date(record.timestamp).toISOString()).toBe(record.timestamp);
    expect(record).toMatchObject({ action: 'given', noticeVersion: '1', language: 'en', purposes: { essential: true, analytics: true, marketing: true } });
    expect(record.userAgent).toBeUndefined();
    expect(bar.getConsent().recordId).toBe(record.recordId);
  });

  it('adds the user agent only when asked', () => {
    const record = create({ recordUserAgent: true }).acceptAll();
    expect(record.userAgent).toBe(navigator.userAgent);
  });

  it('works without crypto.randomUUID', () => {
    const original = crypto.randomUUID;
    // @ts-expect-error remove for this test
    crypto.randomUUID = undefined;
    try {
      const record = create().acceptAll();
      expect(record.recordId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    } finally {
      crypto.randomUUID = original;
    }
  });

  it('keeps the last 50 records and exports them as JSON', () => {
    const bar = create();
    for (let i = 0; i < 55; i++) (i % 2 ? bar.acceptAll() : bar.rejectAll());
    const records = bar.getRecords();
    expect(records).toHaveLength(50);
    const exported = JSON.parse(bar.exportRecords()) as ConsentRecord[];
    expect(exported).toEqual(records);
    // A new page load still sees them.
    bar.destroy();
    expect(create().getRecords()).toHaveLength(50);
  });

  it('sends each record to recordEndpoint with sendBeacon', async () => {
    const beacon = vi.fn((_url: string, _body: Blob) => true);
    Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: beacon });
    try {
      const bar = create({ recordEndpoint: '/api/consent' });
      const record = bar.acceptAll();
      expect(beacon).toHaveBeenCalledTimes(1);
      const [url, body] = beacon.mock.calls[0]!;
      expect(url).toBe('/api/consent');
      expect(body.type).toBe('application/json');
      expect(JSON.parse(await body.text())).toEqual(record);
    } finally {
      delete (navigator as unknown as Record<string, unknown>).sendBeacon;
    }
  });

  it('falls back to fetch with keepalive', () => {
    const beacon = vi.fn(() => false);
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null)));
    Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: beacon });
    vi.stubGlobal('fetch', fetchMock);
    try {
      const record = create({ recordEndpoint: 'https://api.example.in/consent' }).rejectAll();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
      expect(url).toBe('https://api.example.in/consent');
      expect(init).toMatchObject({ method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' } });
      expect(JSON.parse(init.body as string)).toEqual(record);
    } finally {
      delete (navigator as unknown as Record<string, unknown>).sendBeacon;
      vi.unstubAllGlobals();
    }
  });

  it('does not send anything without recordEndpoint', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    try {
      create().acceptAll();
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('events', () => {
  it('fires consent, change, show, hide and the DOM event', () => {
    const onConsent = vi.fn();
    const bar = track(createConsentBar(makeConfig({ onConsent, autoShow: false })));
    const log: string[] = [];
    bar.on('show', (e) => log.push(`show:${e.view}`));
    bar.on('hide', (e) => log.push(`hide:${e.view}`));
    bar.on('consent', (e) => log.push(`consent:${e.record.action}`));
    const off = bar.on('change', (e) => log.push(`change:${e.changed.join(',')}`));
    const domEvents: CustomEvent[] = [];
    const listener = (e: Event) => domEvents.push(e as CustomEvent);
    document.addEventListener('consentbar:change', listener);
    try {
      bar.show();
      bar.openPreferences();
      bar.acceptAll();
      off();
      bar.rejectAll();
      expect(log).toEqual([
        'show:banner',
        'show:preferences',
        'hide:preferences',
        'hide:banner',
        'consent:given',
        'change:analytics,marketing',
        'consent:withdrawn',
      ]);
      expect(onConsent).toHaveBeenCalledTimes(2);
      expect(onConsent.mock.calls[0]![0].purposes.analytics).toBe(true);
      expect(domEvents).toHaveLength(2);
      expect(domEvents[1]!.detail.consent.purposes.analytics).toBe(false);
    } finally {
      document.removeEventListener('consentbar:change', listener);
    }
  });

  it('a listener that throws does not stop the others', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const bar = create();
    const ok = vi.fn();
    bar.on('consent', () => {
      throw new Error('boom');
    });
    bar.on('consent', ok);
    bar.acceptAll();
    expect(ok).toHaveBeenCalled();
    expect(errors).toHaveBeenCalled();
    errors.mockRestore();
  });

  it('consentChecker() returns a function for other libraries', () => {
    const bar = create();
    const check = consentChecker(bar);
    expect(check('analytics')).toBe(false);
    expect(check('essential')).toBe(true);
    bar.update({ analytics: true });
    expect(check('analytics')).toBe(true);
    expect(check('unknown')).toBe(false);
    expect(() => consentChecker({} as never)).toThrow(/createConsentBar/);
  });
});

describe('languages', () => {
  it('sets lang and dir and switches language', () => {
    const bar = create();
    const root = $('.cb-root');
    expect(root.getAttribute('lang')).toBe('en');
    expect(root.getAttribute('dir')).toBe('ltr');
    const events: string[] = [];
    bar.on('language', (e) => events.push(`${e.language}:${e.dir}`));
    bar.setLanguage('hi');
    expect(root.getAttribute('lang')).toBe('hi');
    expect($('.cb-banner [data-action="accept"]').textContent).toBe(hi.texts.acceptAll);
    bar.setLanguage('ur');
    expect(root.getAttribute('dir')).toBe('rtl');
    bar.setLanguage('ks');
    expect(root.getAttribute('dir')).toBe('rtl');
    bar.setLanguage('sd');
    expect(root.getAttribute('dir')).toBe('rtl');
    bar.setLanguage('ta');
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(events).toEqual(['hi:ltr', 'ur:rtl', 'ks:rtl', 'sd:rtl', 'ta:ltr']);
    expect(() => bar.setLanguage('xx')).toThrow(/not offered/);
  });

  it('lists all 23 languages by their own name in the switcher', () => {
    create();
    const options = Array.from(shadow().querySelectorAll<HTMLOptionElement>('.cb-banner select option'));
    expect(options).toHaveLength(23);
    const names = options.map((o) => o.textContent);
    expect(names).toContain('हिन्दी');
    expect(names).toContain('தமிழ்');
    expect(names).toContain('اردو');
    expect(options.find((o) => o.value === 'ur')!.getAttribute('dir')).toBe('rtl');
  });

  it('changes language from the switcher', () => {
    const bar = create();
    const select = $('.cb-banner select') as HTMLSelectElement;
    select.value = 'bn';
    select.dispatchEvent(new Event('change'));
    expect(bar.getLanguage()).toBe('bn');
    expect($('.cb-title').textContent).toBe('আপনার গোপনীয়তার পছন্দ');
  });

  it('shows purpose titles in the current language', () => {
    const bar = create({ language: 'hi' });
    bar.openPreferences();
    expect($('.cb-purpose[data-purpose="analytics"] h3').textContent).toBe('विश्लेषण');
    bar.setLanguage('ta');
    expect($('.cb-purpose[data-purpose="analytics"] h3').textContent).toBe('Analytics');
  });

  it('picks the browser language, then English', () => {
    const spy = vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['ta-IN', 'en']);
    try {
      const bar = track(createConsentBar({ ...makeConfig(), language: undefined }));
      expect(bar.getLanguage()).toBe('ta');
      bar.destroy();
      spy.mockReturnValue(['fr-FR']);
      const bar2 = track(createConsentBar({ ...makeConfig(), language: undefined, languages: ['en', 'hi'] }));
      expect(['en', 'hi']).toContain(bar2.getLanguage());
    } finally {
      spy.mockRestore();
    }
  });

  it('remembers the language the user picked', () => {
    let bar = create();
    bar.setLanguage('mr');
    bar.acceptAll();
    bar.destroy();
    bar = create({ language: 'en' });
    expect(bar.getLanguage()).toBe('mr');
  });

  it('limits the switcher to `languages` and hides it for one language', () => {
    let bar = create({ languages: ['en', 'hi', 'ta'] });
    expect($$('.cb-banner select option').map((o) => (o as HTMLOptionElement).value)).toEqual(['en', 'hi', 'ta']);
    bar.destroy();
    bar = create({ languages: ['en'] });
    expect(shadow().querySelector('.cb-banner select')).toBeNull();
  });

  it('accepts language objects and text overrides', () => {
    const bar = create({
      languages: ['en', { code: 'fr', name: 'Français', texts: { acceptAll: 'Tout accepter' } }],
      texts: { en: { acceptAll: 'Allow all' } },
    });
    expect($('.cb-banner [data-action="accept"]').textContent).toBe('Allow all');
    bar.setLanguage('fr');
    expect($('.cb-banner [data-action="accept"]').textContent).toBe('Tout accepter');
    // Missing texts fall back to English.
    expect($('.cb-banner [data-action="reject"]').textContent).toBe('Reject all');
  });
});

describe('keyboard and focus', () => {
  it('moves focus into the dialog, traps Tab and closes on Escape', () => {
    const bar = create();
    const choose = $('.cb-banner [data-action="choose"]');
    choose.focus();
    expect(shadow().activeElement).toBe(choose);
    choose.click();
    const d = dialog();
    expect(d.getAttribute('aria-modal')).toBe('true');
    expect(shadow().getElementById(d.getAttribute('aria-labelledby')!)?.textContent).toBe('Privacy preferences');
    expect(shadow().activeElement).toBe(d);

    const focusable = Array.from(d.querySelectorAll<HTMLElement>('button, a[href], select'));
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    expect(first.classList.contains('cb-close')).toBe(true);
    expect(last.getAttribute('data-action')).toBe('save');

    last.focus();
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    last.dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(true);
    expect(shadow().activeElement).toBe(first);

    const back = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
    first.dispatchEvent(back);
    expect(shadow().activeElement).toBe(last);

    last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(overlay().hidden).toBe(true);
    expect(shadow().activeElement).toBe(choose);
    expect(bar.getConsent().decided).toBe(false);
  });

  it('returns focus to an opener outside the bar', () => {
    const bar = create();
    const button = document.createElement('button');
    button.textContent = 'Cookie settings';
    document.body.append(button);
    button.focus();
    bar.openPreferences();
    expect(shadow().activeElement).toBe(dialog());
    bar.closePreferences();
    expect(document.activeElement).toBe(button);
  });

  it('keeps the opener after a language change in the panel', () => {
    const bar = create();
    const choose = $('.cb-banner [data-action="choose"]');
    choose.focus();
    choose.click();
    bar.setLanguage('ur');
    bar.closePreferences();
    expect(shadow().activeElement?.getAttribute('data-k')).toBe('choose');
  });

  it('moves focus to the floating button after a choice from the banner', () => {
    create();
    const accept = $('.cb-banner [data-action="accept"]');
    accept.focus();
    accept.click();
    expect(shadow().activeElement).toBe($('.cb-float'));
  });

  it('closes the panel when the backdrop is clicked', () => {
    const bar = create();
    bar.openPreferences();
    overlay().dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(overlay().hidden).toBe(true);
  });
});

describe('destroy', () => {
  it('removes the interface and keeps the choice', () => {
    const bar = create();
    bar.acceptAll();
    bar.destroy();
    expect(document.querySelector('[data-consentbar]')).toBeNull();
    expect(create().hasConsent('analytics')).toBe(true);
  });
});
