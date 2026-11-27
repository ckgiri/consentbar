// The saved choice: its format and its rules. No browser code here, so the
// banner (storage.ts, controller.ts) and the server reader (server.ts) share it.

/** One day in milliseconds. */
export const DAY_MS = 86_400_000;

/** The saved choice. Short keys keep the cookie small. Internal. */
export interface StoredConsent {
  /** Notice version. */
  v: string;
  /** Timestamp (ISO). */
  t: string;
  /** Purpose values (not required purposes). */
  p: Record<string, boolean>;
  /** Language code. */
  l: string;
  /** Record id. */
  id: string;
}

/** Reads the saved JSON. Returns `null` for anything that is not a valid saved choice. Internal. */
export function parseStored(raw: string | null | undefined): StoredConsent | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<StoredConsent> | null;
    if (
      !value ||
      typeof value !== 'object' ||
      typeof value.v !== 'string' ||
      typeof value.t !== 'string' ||
      typeof value.id !== 'string' ||
      typeof value.l !== 'string' ||
      !value.p ||
      typeof value.p !== 'object'
    ) {
      return null;
    }
    const p: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(value.p)) p[k] = v === true;
    return { v: value.v, t: value.t, p, l: value.l, id: value.id };
  } catch {
    return null;
  }
}

/**
 * `true` when a saved choice still counts: same notice version, not expired,
 * and every optional purpose was asked. Internal.
 */
export function isStillValid(
  s: StoredConsent,
  version: string,
  expiresAfterDays: number,
  optionalIds: readonly string[],
  now: number = Date.now(),
): boolean {
  if (s.v !== version) return false;
  const time = Date.parse(s.t);
  if (!Number.isFinite(time) || time + expiresAfterDays * DAY_MS < now) return false;
  // A purpose that was added later has never been asked: ask again.
  for (const id of optionalIds) if (!(id in s.p)) return false;
  return true;
}
