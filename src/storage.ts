import type { ConsentRecord } from './types';
import { parseStored, type StoredConsent } from './stored';

export type { StoredConsent } from './stored';

/** Reads and writes the saved choice. Internal. */
export interface ConsentStore {
  read(): StoredConsent | null;
  write(value: StoredConsent, days: number): void;
  clear(): void;
  readRecords(): ConsentRecord[];
  writeRecords(records: ConsentRecord[]): void;
}

/** Most records kept in the browser. */
export const MAX_RECORDS = 50;

/** Returns `localStorage` when it can be used, otherwise `null`. */
function getLocalStorage(): Storage | null {
  try {
    const s = window.localStorage;
    const key = '__consentbar_test__';
    s.setItem(key, '1');
    s.removeItem(key);
    return s;
  } catch {
    return null;
  }
}

function readCookie(name: string): string | null {
  const parts = document.cookie ? document.cookie.split('; ') : [];
  for (const part of parts) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq) === name) {
      try {
        return decodeURIComponent(part.slice(eq + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function cookieAttributes(maxAgeSeconds: number, domain: string | undefined): string {
  const secure = typeof location !== 'undefined' && location.protocol === 'https:' ? '; Secure' : '';
  const dom = domain ? `; Domain=${domain}` : '';
  return `; Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}; Path=/; SameSite=Lax${secure}${dom}`;
}

/** Creates the store for the chosen storage type. Internal. */
export function createStore(kind: 'cookie' | 'localStorage', name: string, domain?: string): ConsentStore {
  const ls = getLocalStorage();
  const memory: { consent: string | null; records: string | null } = { consent: null, records: null };
  const recordsKey = `${name}_records`;

  const readRecords = (): ConsentRecord[] => {
    let raw: string | null = memory.records;
    if (ls) {
      try {
        raw = ls.getItem(recordsKey);
      } catch {
        /* use memory */
      }
    }
    if (!raw) return [];
    try {
      const list = JSON.parse(raw) as unknown;
      return Array.isArray(list) ? (list as ConsentRecord[]) : [];
    } catch {
      return [];
    }
  };

  const writeRecords = (records: ConsentRecord[]): void => {
    const raw = JSON.stringify(records.slice(-MAX_RECORDS));
    memory.records = raw;
    if (ls) {
      try {
        ls.setItem(recordsKey, raw);
      } catch {
        /* quota or privacy mode: keep in memory */
      }
    }
  };

  if (kind === 'localStorage') {
    return {
      read() {
        let raw = memory.consent;
        if (ls) {
          try {
            raw = ls.getItem(name);
          } catch {
            /* use memory */
          }
        }
        return parseStored(raw);
      },
      write(value) {
        const raw = JSON.stringify(value);
        memory.consent = raw;
        if (ls) {
          try {
            ls.setItem(name, raw);
          } catch {
            /* keep in memory */
          }
        }
      },
      clear() {
        memory.consent = null;
        if (ls) {
          try {
            ls.removeItem(name);
          } catch {
            /* ignore */
          }
        }
      },
      readRecords,
      writeRecords,
    };
  }

  return {
    read() {
      return parseStored(readCookie(name));
    },
    write(value, days) {
      document.cookie = `${name}=${encodeURIComponent(JSON.stringify(value))}${cookieAttributes(days * 86400, domain)}`;
    },
    clear() {
      document.cookie = `${name}=${cookieAttributes(0, domain)}`;
    },
    readRecords,
    writeRecords,
  };
}
