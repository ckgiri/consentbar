/**
 * consentbar/server: read the user's choice on the server.
 *
 * This file has no browser code, so it works in Node.js, Next.js Server
 * Components, route handlers, middleware, Express, Remix, Astro, Nuxt and
 * edge runtimes. It uses the same format and rules as the banner.
 */
import { isStillValid, parseStored } from './stored';

/**
 * The consent read from the cookie. It is plain data (no functions), so it can
 * be sent to the browser, for example as `initialConsent` in react-consent-bar.
 */
export interface ServerConsent {
  /** `true` when the cookie holds a choice that is still valid (same version, not expired). */
  decided: boolean;
  /**
   * Purpose ids with `true` (allowed) or `false`. Required purposes from
   * `options.purposes` are always `true`. Before a valid choice, every other
   * purpose is `false` or missing.
   */
  purposes: Record<string, boolean>;
  /** The notice version that was checked: `options.version`, default `'1'`. */
  noticeVersion: string;
  /** When the user made the choice, or `null` without a valid choice. */
  timestamp: string | null;
  /** Id of the record of the last choice, or `null` without a valid choice. */
  recordId: string | null;
  /** The language saved with the choice, or `null` when there is no cookie. */
  language: string | null;
}

/** A purpose for `options.purposes`: a required purpose id, or a purpose from your consentbar config. */
export type ServerPurpose = string | { readonly id: string; readonly required?: boolean };

/** Options for `readConsent()`. Use the same values as in your consentbar config. */
export interface ServerConsentOptions {
  /** Name of the cookie. Default `'consentbar'`. */
  cookieName?: string;
  /** Version of your notice. A choice saved for another version does not count. Default `'1'`. */
  version?: string | number;
  /** Days until a choice expires. Default `365`. */
  expiresAfterDays?: number;
  /**
   * Your purposes. A string is the id of a required purpose: it is always `true`.
   * You can also pass `config.purposes` from your consentbar config. Then
   * required purposes are read from it, and a choice that misses a purpose you
   * added later does not count, the same as in the browser.
   */
  purposes?: readonly ServerPurpose[];
}

/** An object with `get(name)` that returns `{ value }`, such as the result of Next.js `cookies()`. */
export interface CookieStoreLike {
  get(name: string): { readonly value: string } | undefined | null;
}

/** An object with `get(name)` that returns a header value, such as `Headers`. */
export interface HeadersLike {
  get(name: string): string | null;
}

/** An object with `headers`, such as `Request` or Next.js `NextRequest`. */
export interface RequestLike {
  readonly headers: HeadersLike;
}

/** An object with `headers.cookie`, such as a Node.js or Express request. */
export interface NodeRequestLike {
  readonly headers: { readonly cookie?: string | string[] | undefined };
}

/**
 * Where to read the cookie from: a raw `Cookie` header string, a `Request`,
 * a `Headers` object, a Node.js or Express request, or the result of Next.js
 * `await cookies()`. `null` and `undefined` mean "no cookie".
 */
export type ConsentSource = CookieStoreLike | RequestLike | NodeRequestLike | HeadersLike | string | null | undefined;

const NEEDS = 'readConsent() needs cookies(), a Request, Headers, a Node.js request or a Cookie header string.';

function fail(message: string): never {
  throw new TypeError(`consentbar/server: ${message}`);
}

/** Finds a cookie in a `Cookie` header. The first one with that name wins, as in the browser. */
function fromHeader(header: string | null | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return null;
}

function isHeaders(value: object): value is HeadersLike {
  if (typeof Headers !== 'undefined' && value instanceof Headers) return true;
  return typeof (value as { append?: unknown }).append === 'function';
}

function readCookieValue(source: ConsentSource, name: string): string | null {
  if (source === null || source === undefined) return null;
  if (typeof source === 'string') return fromHeader(source, name);
  if (typeof source !== 'object' && typeof source !== 'function') fail(NEEDS);
  if (typeof (source as { then?: unknown }).then === 'function') {
    fail('readConsent() got a Promise. In Next.js 15 and newer, cookies() is async: pass await cookies().');
  }
  const headers = (source as { headers?: unknown }).headers;
  if (headers && typeof headers === 'object') {
    // Request, NextRequest: headers has get().
    if (typeof (headers as HeadersLike).get === 'function') return fromHeader((headers as HeadersLike).get('cookie'), name);
    // Node.js and Express: headers is a plain object.
    const raw = (headers as { cookie?: string | string[] }).cookie;
    return fromHeader(Array.isArray(raw) ? raw.join('; ') : raw, name);
  }
  const getter = (source as { get?: unknown }).get;
  if (typeof getter !== 'function') fail(NEEDS);
  if (isHeaders(source)) return fromHeader(source.get('cookie'), name);
  const item = (source as { get(name: string): unknown }).get(name);
  if (typeof item === 'string') return item;
  if (item && typeof item === 'object' && typeof (item as { value?: unknown }).value === 'string') {
    return (item as { value: string }).value;
  }
  return null;
}

/** Next.js cookies() gives the decoded value; a raw header gives the encoded one. */
function decodeValue(raw: string | null): string | null {
  if (!raw || raw.startsWith('{')) return raw;
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

/**
 * Reads the consentbar cookie on the server and returns the user's choice.
 *
 * A choice counts only when its version matches `options.version` and it is
 * not older than `options.expiresAfterDays`, the same rules the banner uses.
 * Choices saved with `storage: 'localStorage'` cannot be read on the server.
 *
 * @example
 * import { readConsent } from 'consentbar/server'
 * const consent = readConsent(req.headers.cookie)   // Express
 * consent.purposes.analytics                        // => true or false
 */
export function readConsent(source: ConsentSource, options: ServerConsentOptions = {}): ServerConsent {
  if (!options || typeof options !== 'object') fail('the options of readConsent() must be an object.');
  const name = options.cookieName ?? 'consentbar';
  const version = String(options.version ?? '1');
  const days = options.expiresAfterDays ?? 365;
  if (typeof days !== 'number' || !(days > 0)) fail('options.expiresAfterDays must be a positive number.');

  const requiredIds: string[] = [];
  const optionalIds: string[] = [];
  let knowsOptional = false;
  for (const p of options.purposes ?? []) {
    if (typeof p === 'string') {
      requiredIds.push(p);
    } else if (p && typeof p.id === 'string') {
      knowsOptional = true;
      if (p.required === true) requiredIds.push(p.id);
      else optionalIds.push(p.id);
    } else {
      fail('options.purposes must list purpose ids or purposes with an id.');
    }
  }

  const stored = parseStored(decodeValue(readCookieValue(source, name)));
  const choice = stored && isStillValid(stored, version, days, optionalIds) ? stored : null;

  const purposes: Record<string, boolean> = {};
  if (knowsOptional) {
    for (const id of optionalIds) purposes[id] = choice?.p[id] === true;
  } else if (choice) {
    for (const [id, value] of Object.entries(choice.p)) purposes[id] = value;
  }
  for (const id of requiredIds) purposes[id] = true;

  return {
    decided: choice !== null,
    purposes,
    noticeVersion: version,
    timestamp: choice ? choice.t : null,
    recordId: choice ? choice.id : null,
    language: stored ? stored.l : null,
  };
}

/**
 * Returns `true` when the purpose is allowed in a result of `readConsent()`.
 * Unknown ids return `false`.
 *
 * @example
 * if (hasConsent(readConsent(request), 'analytics')) { ... }
 */
export function hasConsent(consent: Pick<ServerConsent, 'purposes'>, purposeId: string): boolean {
  return consent.purposes[purposeId] === true;
}
