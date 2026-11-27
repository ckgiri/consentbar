// @vitest-environment happy-dom
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createConsentBar } from '../src/index';
import { hasConsent, readConsent } from '../src/server';
import { clearAll, makeConfig } from './helpers';

afterEach(() => {
  vi.useRealTimers();
  clearAll();
});

const DAY = 86_400_000;

/** Makes a real cookie with the banner and returns the Cookie header a browser would send. */
function realCookie(choose: (bar: ReturnType<typeof createConsentBar>) => void, extra = {}): string {
  const bar = createConsentBar(makeConfig(extra));
  choose(bar);
  bar.destroy();
  return document.cookie;
}

const sources = (header: string) => ({
  'Cookie header string': header,
  Headers: new Headers({ cookie: header }),
  'Request-like (headers.get)': { headers: new Headers({ cookie: header }) },
  'Node.js / Express request (headers.cookie)': { headers: { cookie: header } },
  'cookies() store (decoded value)': {
    get: (name: string) => {
      const found = header.split('; ').find((part) => part.startsWith(`${name}=`));
      return found ? { value: decodeURIComponent(found.slice(name.length + 1)) } : undefined;
    },
  },
});

describe('readConsent() reads a cookie written by the banner', () => {
  it('reads every source type', () => {
    const header = realCookie((bar) => bar.update({ analytics: true }));
    expect(header).toMatch(/consentbar=/);
    for (const [label, source] of Object.entries(sources(`theme=dark; ${header}; other=1`))) {
      const consent = readConsent(source, { purposes: makeConfig().purposes });
      expect(consent.decided, label).toBe(true);
      expect(consent.purposes, label).toEqual({ essential: true, analytics: true, marketing: false });
      expect(consent.language, label).toBe('en');
      expect(consent.noticeVersion, label).toBe('1');
      expect(consent.timestamp, label).toMatch(/^\d{4}-\d\d-\d\dT/);
      expect(hasConsent(consent, 'analytics'), label).toBe(true);
      expect(hasConsent(consent, 'marketing'), label).toBe(false);
      expect(hasConsent(consent, 'unknown'), label).toBe(false);
    }
  });

  it('agrees with the banner after accept, reject and withdraw', () => {
    const cases: Array<[string, (bar: ReturnType<typeof createConsentBar>) => void, Record<string, boolean>]> = [
      ['acceptAll', (bar) => bar.acceptAll(), { essential: true, analytics: true, marketing: true }],
      ['rejectAll', (bar) => bar.rejectAll(), { essential: true, analytics: false, marketing: false }],
      ['withdraw', (bar) => { bar.acceptAll(); bar.withdraw('marketing'); }, { essential: true, analytics: true, marketing: false }],
    ];
    for (const [label, choose, expected] of cases) {
      clearAll();
      const consent = readConsent(realCookie(choose), { purposes: makeConfig().purposes });
      expect(consent.purposes, label).toEqual(expected);
      expect(consent.decided, label).toBe(true);
    }
  });

  it('without options, returns the saved purposes as they are', () => {
    const consent = readConsent(realCookie((bar) => bar.acceptAll()));
    expect(consent.purposes).toEqual({ analytics: true, marketing: true });
  });

  it('a string in options.purposes is a required purpose', () => {
    expect(readConsent('', { purposes: ['essential'] }).purposes).toEqual({ essential: true });
  });
});

describe('readConsent() follows the same rules as the banner', () => {
  it('a choice for another notice version does not count', () => {
    const header = realCookie((bar) => bar.acceptAll(), { version: '1' });
    expect(readConsent(header, { version: '2' }).decided).toBe(false);
    expect(readConsent(header, { version: '1' }).decided).toBe(true);
  });

  it('an expired choice does not count', () => {
    const header = realCookie((bar) => bar.acceptAll());
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 366 * DAY);
    expect(readConsent(header).decided).toBe(false);
    expect(readConsent(header, { expiresAfterDays: 400 }).decided).toBe(true);
  });

  it('a purpose added later means the user must choose again', () => {
    const header = realCookie((bar) => bar.acceptAll());
    const purposes = [...makeConfig().purposes, { id: 'chat', title: 'Chat', description: 'Live chat.' }];
    const consent = readConsent(header, { purposes });
    expect(consent.decided).toBe(false);
    expect(consent.purposes).toEqual({ essential: true, analytics: false, marketing: false, chat: false });
  });

  it('the banner and readConsent() agree on validity for the same cookie', () => {
    const header = realCookie((bar) => bar.acceptAll(), { version: '3' });
    const bar = createConsentBar(makeConfig({ version: '3' }));
    expect(bar.getConsent().decided).toBe(readConsent(header, { version: '3', purposes: makeConfig().purposes }).decided);
    bar.destroy();
  });

  it('uses a custom cookie name', () => {
    const header = realCookie((bar) => bar.acceptAll(), { cookieName: 'privacy' });
    expect(readConsent(header).decided).toBe(false);
    expect(readConsent(header, { cookieName: 'privacy' }).decided).toBe(true);
  });
});

describe('readConsent() with missing or broken input', () => {
  it('no cookie means not decided', () => {
    for (const source of [null, undefined, '', 'theme=dark', { headers: {} }, new Headers()]) {
      const consent = readConsent(source as never, { purposes: ['essential'] });
      expect(consent).toEqual({ decided: false, purposes: { essential: true }, noticeVersion: '1', timestamp: null, recordId: null, language: null });
    }
  });

  it('malformed cookies are ignored', () => {
    for (const value of ['%E0%A4%A', 'not-json', '%7B%7D', '%5B1%2C2%5D', '%7B%22v%22%3A1%7D']) {
      expect(readConsent(`consentbar=${value}`).decided, value).toBe(false);
    }
  });

  it('the result is plain data', () => {
    const consent = readConsent(realCookie((bar) => bar.acceptAll()));
    expect(JSON.parse(JSON.stringify(consent))).toEqual(consent);
    expect(Object.values(consent).some((v) => typeof v === 'function')).toBe(false);
  });

  it('clear errors', () => {
    expect(() => readConsent(Promise.resolve({}) as never)).toThrow(/await cookies\(\)/);
    expect(() => readConsent(42 as never)).toThrow(TypeError);
    expect(() => readConsent({} as never)).toThrow(/needs cookies\(\), a Request, Headers/);
    expect(() => readConsent('', { expiresAfterDays: 0 })).toThrow(/expiresAfterDays/);
  });
});

describe('the built server entry', () => {
  it('has no browser code and works in plain Node.js (no DOM)', () => {
    execFileSync('npx', ['tsup'], { cwd: resolve(__dirname, '..'), stdio: 'ignore' });
    for (const file of ['server.js', 'server.cjs']) {
      expect(readFileSync(resolve(__dirname, '../dist', file), 'utf8'), file).not.toMatch(/document\.|window\.|localStorage/);
    }
    const header = realCookie((bar) => bar.acceptAll());
    const out = execFileSync(
      process.execPath,
      ['-e', `const { readConsent } = require(${JSON.stringify(resolve(__dirname, '../dist/server.cjs'))}); console.log(JSON.stringify(readConsent(new Request('https://example.in/', { headers: { cookie: process.env.COOKIE } })).purposes))`],
      { env: { ...process.env, COOKIE: header }, encoding: 'utf8' },
    );
    expect(JSON.parse(out)).toEqual({ analytics: true, marketing: true });
  });
});
