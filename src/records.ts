import type { ConsentRecord } from './types';

/**
 * Returns a random version 4 UUID. Uses `crypto.randomUUID()` when it exists
 * (it needs HTTPS), then `crypto.getRandomValues()`, then `Math.random()`.
 */
export function randomId(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c && typeof c.randomUUID === 'function') {
    try {
      return c.randomUUID();
    } catch {
      /* fall through */
    }
  }
  const bytes = new Uint8Array(16);
  if (c && typeof c.getRandomValues === 'function') {
    c.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  let hex = '';
  for (const b of bytes) hex += b.toString(16).padStart(2, '0');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Sends a record to your server as JSON. Uses `navigator.sendBeacon()`, which
 * also works while the page closes, and falls back to `fetch()` with
 * `keepalive`. Errors are ignored: sending must never break the page.
 */
export function sendRecord(url: string, record: ConsentRecord): void {
  const body = JSON.stringify(record);
  try {
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    if (nav && typeof nav.sendBeacon === 'function' && typeof Blob !== 'undefined') {
      if (nav.sendBeacon(url, new Blob([body], { type: 'application/json' }))) return;
    }
  } catch {
    /* fall back to fetch */
  }
  try {
    if (typeof fetch === 'function') {
      fetch(url, {
        method: 'POST',
        body,
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        credentials: 'same-origin',
      }).catch(() => undefined);
    }
  } catch {
    /* ignore */
  }
}
