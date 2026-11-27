/** Reads the purpose ids from a `data-consent` attribute. Several ids can be separated by spaces or commas. */
function purposesOf(el: Element): string[] {
  return (el.getAttribute('data-consent') ?? '').split(/[\s,]+/).filter(Boolean);
}

/**
 * Activates blocked scripts and iframes whose purposes all have consent.
 *
 * - `<script type="text/plain" data-consent="analytics" src="...">` and inline
 *   scripts are replaced by a real script. Put the real type (for example
 *   `module`) in `data-type`.
 * - `<iframe data-consent="video" data-src="...">` gets its `src`.
 *
 * Returns the number of elements activated.
 */
export function activateElements(doc: Document, hasConsent: (purposeId: string) => boolean): number {
  let count = 0;
  const allowed = (el: Element): boolean => {
    const ids = purposesOf(el);
    return ids.length > 0 && ids.every(hasConsent);
  };

  const scripts = Array.from(doc.querySelectorAll('script[type="text/plain"][data-consent]'));
  for (const old of scripts) {
    if (!allowed(old) || !old.parentNode) continue;
    const script = doc.createElement('script');
    for (const attr of Array.from(old.attributes)) {
      if (attr.name === 'type' || attr.name === 'data-type') continue;
      script.setAttribute(attr.name, attr.value);
    }
    const realType = old.getAttribute('data-type');
    if (realType) script.setAttribute('type', realType);
    const nonce = (old as HTMLScriptElement).nonce;
    if (nonce) script.nonce = nonce;
    // Keep the order of external scripts unless the page asked for async.
    if (!old.hasAttribute('async')) script.async = false;
    if (!old.hasAttribute('src')) script.text = old.textContent ?? '';
    script.setAttribute('data-consent-activated', '');
    old.parentNode.replaceChild(script, old);
    count++;
  }

  const frames = Array.from(doc.querySelectorAll('iframe[data-consent][data-src]'));
  for (const frame of frames) {
    if (!allowed(frame)) continue;
    frame.setAttribute('src', frame.getAttribute('data-src') ?? '');
    frame.removeAttribute('data-src');
    frame.setAttribute('data-consent-activated', '');
    count++;
  }
  return count;
}
