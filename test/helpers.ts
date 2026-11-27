import { afterEach } from 'vitest';
import type { ConsentBarConfig, ConsentBarController } from '../src/index';

export const NOTICE = {
  fiduciaryName: 'Example Pvt Ltd',
  privacyPolicyUrl: 'https://example.in/privacy',
  contactEmail: 'grievance@example.in',
  boardComplaintUrl: 'https://www.dpb.gov.in/',
};

export function makeConfig(extra: Partial<ConsentBarConfig> = {}): ConsentBarConfig {
  return {
    purposes: [
      { id: 'essential', title: 'Essential', description: 'Login and security.', required: true },
      { id: 'analytics', title: { en: 'Analytics', hi: 'विश्लेषण' }, description: 'Count visits.', dataItems: ['Pages visited', 'Device type'] },
      { id: 'marketing', title: 'Marketing', description: 'Show offers.' },
    ],
    notice: NOTICE,
    language: 'en',
    ...extra,
  };
}

const created: ConsentBarController[] = [];

/** Remembers a controller so it is destroyed after the test. */
export function track(bar: ConsentBarController): ConsentBarController {
  created.push(bar);
  return bar;
}

export function clearAll(): void {
  for (const bar of created.splice(0)) bar.destroy();
  for (const part of document.cookie.split('; ')) {
    const name = part.split('=')[0];
    if (name) document.cookie = `${name}=; Max-Age=0; Path=/`;
  }
  try {
    localStorage.clear();
  } catch {
    /* ignore */
  }
  document.body.innerHTML = '';
  document.head.querySelectorAll('#consentbar-style').forEach((el) => el.remove());
}

afterEach(clearAll);

/** The shadow root of the first consent bar on the page. */
export function shadow(): ShadowRoot {
  const host = document.querySelector('[data-consentbar]');
  if (!host || !host.shadowRoot) throw new Error('no consent bar');
  return host.shadowRoot;
}

export function $(selector: string): HTMLElement {
  const el = shadow().querySelector<HTMLElement>(selector);
  if (!el) throw new Error(`not found: ${selector}`);
  return el;
}

export function $$(selector: string): HTMLElement[] {
  return Array.from(shadow().querySelectorAll<HTMLElement>(selector));
}

export function banner(): HTMLElement {
  return $('.cb-banner');
}

export function overlay(): HTMLElement {
  return $('.cb-overlay');
}

export function dialog(): HTMLElement {
  return $('[role="dialog"]');
}

export function key(target: Element, k: string, shiftKey = false): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true, cancelable: true, composed: true });
  target.dispatchEvent(event);
  return event;
}
