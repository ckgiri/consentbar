import { activateElements } from './gate';
import { en } from './languages/en';
import { randomId, sendRecord } from './records';
import { createStore, type StoredConsent } from './storage';
import { STYLES } from './styles';
import type { ConsentBarLanguage, ConsentBarLanguageInput, ConsentBarTexts } from './texts';
import type {
  ConsentAction,
  ConsentBarConfig,
  ConsentBarController,
  ConsentBarEvent,
  ConsentBarEventMap,
  ConsentRecord,
  ConsentSnapshot,
  LocalizedList,
  LocalizedText,
  Purpose,
} from './types';

const ID_PATTERN = /^[A-Za-z0-9_-]+$/;
const DAY_MS = 86_400_000;

const ICON_CLOSE =
  '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>';
const ICON_SHIELD =
  '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.5l7.5 3v5.7c0 4.6-3.1 8.8-7.5 10.3-4.4-1.5-7.5-5.7-7.5-10.3V5.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 12.2l2.4 2.4 4.6-4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

let instanceCount = 0;

type Child = Node | string | null | undefined | false;

/** Creates an element. `false` and `undefined` attributes are skipped. */
function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | boolean | undefined> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value === undefined) continue;
    el.setAttribute(name, value === true ? '' : value);
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child);
  }
  return el;
}

/** Only allows http(s), relative and mailto links. */
function safeUrl(url: string): string {
  return /^\s*(javascript|data|vbscript):/i.test(url) ? '#' : url;
}

function fail(message: string): never {
  throw new TypeError(`consentbar: ${message}`);
}

function validate(config: ConsentBarConfig): void {
  if (!config || typeof config !== 'object') fail('createConsentBar() needs a config object.');
  if (!Array.isArray(config.purposes) || config.purposes.length === 0) {
    fail('config.purposes must be a non-empty array of purposes.');
  }
  const seen = new Set<string>();
  for (const p of config.purposes as Purpose[]) {
    if (!p || typeof p.id !== 'string' || !ID_PATTERN.test(p.id)) {
      fail(`every purpose needs an id made of letters, digits, '_' or '-'. Got ${JSON.stringify(p?.id)}.`);
    }
    if (seen.has(p.id)) fail(`the purpose id '${p.id}' is used twice.`);
    seen.add(p.id);
    if (p.title === undefined || p.description === undefined) {
      fail(`the purpose '${p.id}' needs a title and a description.`);
    }
  }
  const n = config.notice;
  if (!n || typeof n !== 'object') fail('config.notice is required (fiduciaryName, privacyPolicyUrl, contactEmail).');
  for (const key of ['fiduciaryName', 'privacyPolicyUrl', 'contactEmail'] as const) {
    if (typeof n[key] !== 'string' || n[key].trim() === '') fail(`config.notice.${key} must be a non-empty string.`);
  }
  if (
    config.expiresAfterDays !== undefined &&
    (typeof config.expiresAfterDays !== 'number' || !(config.expiresAfterDays > 0))
  ) {
    fail('config.expiresAfterDays must be a positive number.');
  }
}

function normalizeLanguage(
  item: string | ConsentBarLanguage | ConsentBarLanguageInput,
  builtins: Map<string, ConsentBarLanguage>,
): ConsentBarLanguage {
  if (typeof item === 'string') {
    const found = builtins.get(item.toLowerCase());
    if (!found) {
      fail(
        `unknown language '${item}'. Built-in codes here: ${[...builtins.keys()].join(', ')}. ` +
          `With 'consentbar/core', import the language object and pass it instead.`,
      );
    }
    return found;
  }
  if (!item || typeof item.code !== 'string' || typeof item.name !== 'string' || !item.texts) {
    fail('a language object needs code, name and texts.');
  }
  const code = item.code.toLowerCase();
  const base = builtins.get(code);
  return {
    code,
    name: item.name,
    englishName: item.englishName ?? base?.englishName ?? item.name,
    dir: item.dir ?? base?.dir ?? 'ltr',
    texts: { ...en.texts, ...base?.texts, ...item.texts },
  };
}

function pick<T>(value: string | Readonly<Record<string, T>>, lang: string): T | string {
  if (typeof value === 'string') return value;
  const base = lang.split('-')[0] ?? lang;
  const hit = value[lang] ?? value[base] ?? value.en;
  if (hit !== undefined) return hit;
  const first = Object.values(value)[0];
  return first === undefined ? '' : first;
}

function localize(value: LocalizedText, lang: string): string {
  return String(pick(value, lang));
}

function localizeList(value: LocalizedList | undefined, lang: string): readonly string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value as readonly string[];
  const base = lang.split('-')[0] ?? lang;
  const map = value as Readonly<Record<string, readonly string[]>>;
  return map[lang] ?? map[base] ?? map.en ?? Object.values(map)[0] ?? [];
}

/**
 * Builds a consent bar. Shared by the main entry (all languages) and
 * `consentbar/core` (English only). Internal.
 */
export function createController(
  config: ConsentBarConfig,
  builtinLanguages: readonly ConsentBarLanguage[],
): ConsentBarController {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error(
      'consentbar: createConsentBar() needs a browser and cannot run on the server. ' +
        'Call it in the browser, for example inside useEffect() in React or onMounted() in Vue.',
    );
  }
  validate(config);

  const uid = `cb${++instanceCount}`;
  const version = String(config.version ?? '1');
  const expiresAfterDays = config.expiresAfterDays ?? 365;
  const purposes: Purpose[] = config.purposes.map((p) => ({ ...p }));
  const requiredIds = purposes.filter((p) => p.required === true).map((p) => p.id);
  const optionalIds = purposes.filter((p) => p.required !== true).map((p) => p.id);
  const store = createStore(config.storage ?? 'cookie', config.cookieName ?? 'consentbar', config.cookieDomain);
  const notice = config.notice;
  const floating = config.floatingButton ?? true;
  const gateOn = config.gateScripts !== false;

  const builtinMap = new Map(builtinLanguages.map((l) => [l.code, l]));
  const languages: ConsentBarLanguage[] = [];
  for (const item of config.languages ?? builtinLanguages) {
    const lang = normalizeLanguage(item, builtinMap);
    const at = languages.findIndex((l) => l.code === lang.code);
    if (at >= 0) languages[at] = lang;
    else languages.push(lang);
  }
  if (languages.length === 0) fail('config.languages must list at least one language.');

  const listeners: { [E in ConsentBarEvent]?: Set<(detail: ConsentBarEventMap[E]) => void> } = {};

  // ---- state -------------------------------------------------------------

  /** Returns the saved choice when it is valid for this notice, otherwise `null`. */
  function readValid(): StoredConsent | null {
    const s = store.read();
    if (!s) return null;
    if (s.v !== version) return null;
    const time = Date.parse(s.t);
    if (!Number.isFinite(time) || time + expiresAfterDays * DAY_MS < Date.now()) return null;
    // A purpose that was added later has never been asked: ask again.
    for (const id of optionalIds) if (!(id in s.p)) return null;
    return s;
  }

  let stored = readValid();
  const storedLanguage = store.read()?.l;

  function matchLanguage(tag: string | undefined | null): string | null {
    if (!tag) return null;
    const lower = tag.toLowerCase();
    if (languages.some((l) => l.code === lower)) return lower;
    const base = lower.split('-')[0];
    if (base && languages.some((l) => l.code === base)) return base;
    return null;
  }

  function detectLanguage(): string {
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    const candidates: (string | undefined)[] = [storedLanguage, config.language];
    if (nav) candidates.push(...(nav.languages ?? []), nav.language);
    for (const c of candidates) {
      const m = matchLanguage(c);
      if (m) return m;
    }
    return languages.some((l) => l.code === 'en') ? 'en' : (languages[0] as ConsentBarLanguage).code;
  }

  let currentLang = detectLanguage();
  let bannerVisible = false;
  let panelOpen = false;
  let destroyed = false;
  let draft: Record<string, boolean> = {};
  let opener: HTMLElement | null = null;
  let openerKey: string | null = null;

  function langObject(): ConsentBarLanguage {
    return languages.find((l) => l.code === currentLang) ?? (languages[0] as ConsentBarLanguage);
  }

  function texts(): ConsentBarTexts {
    const lang = langObject();
    return { ...lang.texts, ...config.texts?.[lang.code] };
  }

  function currentMap(): Record<string, boolean> {
    const map: Record<string, boolean> = {};
    for (const id of requiredIds) map[id] = true;
    for (const id of optionalIds) map[id] = stored ? stored.p[id] === true : false;
    return map;
  }

  function snapshot(): ConsentSnapshot {
    return {
      decided: stored !== null,
      purposes: currentMap(),
      noticeVersion: version,
      timestamp: stored ? stored.t : null,
      recordId: stored ? stored.id : null,
      language: currentLang,
    };
  }

  function emit<E extends ConsentBarEvent>(event: E, detail: ConsentBarEventMap[E]): void {
    const set = listeners[event] as Set<(d: ConsentBarEventMap[E]) => void> | undefined;
    if (!set) return;
    for (const fn of [...set]) {
      try {
        fn(detail);
      } catch (error) {
        console.error(`consentbar: a '${event}' listener threw an error.`, error);
      }
    }
  }

  function runGate(): void {
    if (gateOn) activateElements(document, (id) => hasConsent(id));
  }

  function hasConsent(purposeId: string): boolean {
    if (requiredIds.includes(purposeId)) return true;
    if (!optionalIds.includes(purposeId)) return false;
    return stored !== null && stored.p[purposeId] === true;
  }

  function commit(next: Record<string, boolean>, action: ConsentAction): ConsentRecord {
    const before = currentMap();
    const wasDecided = stored !== null;
    const full: Record<string, boolean> = {};
    for (const id of requiredIds) full[id] = true;
    for (const id of optionalIds) full[id] = next[id] === true;

    const record: ConsentRecord = {
      recordId: randomId(),
      timestamp: new Date().toISOString(),
      action,
      purposes: { ...full },
      noticeVersion: version,
      language: currentLang,
    };
    if (config.recordUserAgent && typeof navigator !== 'undefined' && navigator.userAgent) {
      record.userAgent = navigator.userAgent;
    }

    const p: Record<string, boolean> = {};
    for (const id of optionalIds) p[id] = full[id] === true;
    stored = { v: version, t: record.timestamp, p, l: currentLang, id: record.recordId };
    store.write(stored, expiresAfterDays);

    const records = store.readRecords();
    records.push(record);
    store.writeRecords(records);
    if (config.recordEndpoint) sendRecord(config.recordEndpoint, record);

    const changed = purposes.map((x) => x.id).filter((id) => before[id] !== full[id]);
    const withdrawn = optionalIds.filter((id) => before[id] === true && full[id] === false);

    if (!destroyed) {
      if (panelOpen) closePanel(false);
      if (bannerVisible) setBanner(false);
      sync();
      restoreFocusAfterChoice();
    }
    runGate();

    const snap = snapshot();
    emit('consent', { consent: snap, record });
    try {
      config.onConsent?.(snap, record);
    } catch (error) {
      console.error('consentbar: onConsent threw an error.', error);
    }
    if (changed.length > 0 || !wasDecided) {
      emit('change', { consent: snap, changed });
      try {
        document.dispatchEvent(new CustomEvent('consentbar:change', { detail: { consent: snap, changed } }));
      } catch {
        /* ignore */
      }
    }
    if (withdrawn.length > 0) emit('withdraw', { consent: snap, purposes: withdrawn, record });
    return record;
  }

  // ---- DOM ---------------------------------------------------------------

  const host = document.createElement('div');
  host.setAttribute('data-consentbar', '');
  // `#consentbar` is the documented selector for CSS variables. A second bar on the page gets another id.
  host.id = document.getElementById('consentbar') ? `consentbar-${uid}` : 'consentbar';
  if (config.cssVars) {
    for (const [k, v] of Object.entries(config.cssVars)) host.style.setProperty(k, v);
  }
  let shadow: ShadowRoot | null = null;
  if (typeof host.attachShadow === 'function') {
    try {
      shadow = host.attachShadow({ mode: 'open' });
    } catch {
      shadow = null;
    }
  }
  const root = document.createElement('div');
  root.className = 'cb-root';
  root.setAttribute('data-theme', config.theme ?? 'auto');
  let fallbackStyle: HTMLStyleElement | null = null;
  if (shadow) {
    const style = document.createElement('style');
    style.textContent = STYLES;
    shadow.append(style, root);
  } else {
    host.classList.add('consentbar-host');
    if (!document.getElementById('consentbar-style')) {
      fallbackStyle = document.createElement('style');
      fallbackStyle.id = 'consentbar-style';
      fallbackStyle.textContent = STYLES.replace(':host{all:initial}', '');
      document.head.append(fallbackStyle);
    }
    host.append(root);
  }

  let banner: HTMLElement | null = null;
  let overlay: HTMLElement | null = null;
  let dialog: HTMLElement | null = null;
  let floatBtn: HTMLButtonElement | null = null;

  function activeElement(): Element | null {
    if (shadow) return shadow.activeElement;
    return document.activeElement;
  }

  function deepActiveElement(): HTMLElement | null {
    let el: Element | null = document.activeElement;
    while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
    return el instanceof HTMLElement ? el : null;
  }

  function languageSelect(place: string): HTMLElement | null {
    if (languages.length < 2) return null;
    const t = texts();
    const select = h('select', { class: 'cb-select', id: `${uid}-lang-${place}`, 'data-k': `lang-${place}` });
    for (const lang of languages) {
      const option = h('option', { value: lang.code, lang: lang.code, dir: lang.dir }, lang.name);
      if (lang.code === currentLang) option.selected = true;
      select.append(option);
    }
    select.addEventListener('change', () => api.setLanguage(select.value));
    return h('label', { class: 'cb-lang', for: `${uid}-lang-${place}` }, h('span', {}, t.language), select);
  }

  function actionButtons(place: 'banner' | 'panel'): HTMLElement {
    const t = texts();
    // The three buttons share one class so they always look the same.
    const accept = h('button', { type: 'button', class: 'cb-btn', 'data-action': 'accept', 'data-k': `accept-${place}` }, t.acceptAll);
    const reject = h('button', { type: 'button', class: 'cb-btn', 'data-action': 'reject', 'data-k': `reject-${place}` }, t.rejectAll);
    accept.addEventListener('click', () => api.acceptAll());
    reject.addEventListener('click', () => api.rejectAll());
    if (place === 'banner') {
      const choose = h('button', { type: 'button', class: 'cb-btn', 'data-action': 'choose', 'data-k': 'choose', 'aria-haspopup': 'dialog' }, t.choose);
      choose.addEventListener('click', () => api.openPreferences());
      return h('div', { class: 'cb-actions' }, accept, reject, choose);
    }
    const save = h('button', { type: 'button', class: 'cb-btn', 'data-action': 'save', 'data-k': 'save' }, t.save);
    save.addEventListener('click', () => api.update(draft));
    return h('div', { class: 'cb-actions' }, reject, accept, save);
  }

  function buildBanner(): HTMLElement {
    const t = texts();
    const position = config.position ?? 'bottom';
    const titleId = `${uid}-banner-title`;
    const policy = h('a', { href: safeUrl(notice.privacyPolicyUrl), target: '_blank', rel: 'noopener' }, t.privacyPolicy);
    return h(
      'section',
      { class: 'cb-banner', role: 'region', 'aria-labelledby': titleId, 'data-position': position, hidden: !bannerVisible },
      h('h2', { class: 'cb-title', id: titleId }, t.bannerTitle),
      h('p', { class: 'cb-text' }, t.bannerText),
      actionButtons('banner'),
      h('div', { class: 'cb-meta' }, policy, languageSelect('banner')),
    );
  }

  function buildPurpose(p: Purpose): HTMLElement {
    const t = texts();
    const titleId = `${uid}-p-${p.id}`;
    const descId = `${uid}-pd-${p.id}`;
    const required = p.required === true;
    const checked = required || draft[p.id] === true;
    const sw = h('button', {
      type: 'button',
      class: 'cb-switch',
      role: 'switch',
      'aria-checked': checked ? 'true' : 'false',
      'aria-labelledby': titleId,
      'aria-describedby': descId,
      'aria-disabled': required ? 'true' : undefined,
      'data-purpose': p.id,
      'data-k': `switch-${p.id}`,
    });
    sw.addEventListener('click', () => {
      if (required) return;
      draft[p.id] = !draft[p.id];
      sw.setAttribute('aria-checked', draft[p.id] ? 'true' : 'false');
    });
    const items = localizeList(p.dataItems, currentLang);
    return h(
      'li',
      { class: 'cb-purpose', 'data-purpose': p.id },
      h(
        'div',
        { class: 'cb-purpose-head' },
        h('h3', { class: 'cb-purpose-title', id: titleId }, localize(p.title, currentLang)),
        h('span', { class: 'cb-toggle' }, required ? h('span', { class: 'cb-always' }, t.alwaysOn) : null, sw),
      ),
      h('p', { class: 'cb-pdesc', id: descId }, localize(p.description, currentLang)),
      items.length > 0 ? h('p', { class: 'cb-data' }, h('b', {}, `${t.dataUsed}: `), items.join(', ')) : null,
    );
  }

  function buildNotice(): HTMLElement {
    const t = texts();
    const contact = notice.contactEmail.trim();
    const isUrl = /^https?:\/\//i.test(contact);
    const contactLink = h('a', { href: safeUrl(isUrl ? contact : `mailto:${contact}`), dir: 'ltr' }, contact);
    const links = h(
      'p',
      { class: 'cb-links' },
      h('a', { href: safeUrl(notice.privacyPolicyUrl), target: '_blank', rel: 'noopener' }, t.privacyPolicy),
      notice.boardComplaintUrl
        ? h('a', { href: safeUrl(notice.boardComplaintUrl), target: '_blank', rel: 'noopener' }, t.board)
        : null,
    );
    return h(
      'section',
      { class: 'cb-notice', 'aria-labelledby': `${uid}-notice-title` },
      h('h3', { id: `${uid}-notice-title` }, t.noticeTitle),
      h('dl', {}, h('dt', {}, t.fiduciary), h('dd', {}, notice.fiduciaryName), h('dt', {}, t.grievance), h('dd', {}, contactLink)),
      h('p', {}, t.withdrawHelp),
      links,
      h('p', { class: 'cb-version', dir: 'ltr' }, `v${version}`),
    );
  }

  function buildPanel(): HTMLElement {
    const t = texts();
    const titleId = `${uid}-dialog-title`;
    const descId = `${uid}-dialog-desc`;
    const close = h('button', { type: 'button', class: 'cb-close', 'aria-label': t.close, title: t.close, 'data-k': 'close' });
    close.innerHTML = ICON_CLOSE;
    close.addEventListener('click', () => api.closePreferences());
    dialog = h(
      'div',
      { class: 'cb-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, 'aria-describedby': descId, tabindex: '-1' },
      h('div', { class: 'cb-dialog-head' }, h('h2', { class: 'cb-dialog-title', id: titleId }, t.preferencesTitle), close),
      h(
        'div',
        { class: 'cb-dialog-body' },
        h('p', { id: descId }, t.preferencesText),
        h('ul', { class: 'cb-purposes' }, ...purposes.map(buildPurpose)),
        languageSelect('panel'),
        buildNotice(),
      ),
      h('div', { class: 'cb-dialog-foot' }, actionButtons('panel')),
    );
    dialog.addEventListener('keydown', onDialogKeydown);
    const el = h('div', { class: 'cb-overlay', hidden: !panelOpen }, dialog);
    el.addEventListener('mousedown', (event) => {
      if (event.target === el) api.closePreferences();
    });
    return el;
  }

  function buildFloat(): HTMLButtonElement {
    const t = texts();
    const side = floating === 'right' ? 'right' : 'left';
    const btn = h('button', { type: 'button', class: 'cb-float', 'data-side': side, 'aria-label': t.privacyChoices, title: t.privacyChoices, 'aria-haspopup': 'dialog', 'data-k': 'float' });
    btn.innerHTML = ICON_SHIELD;
    btn.addEventListener('click', () => api.openPreferences());
    return btn;
  }

  function focusables(): HTMLElement[] {
    if (!dialog) return [];
    return Array.from(dialog.querySelectorAll<HTMLElement>('button, a[href], select, input, textarea, [tabindex]:not([tabindex="-1"])')).filter(
      (el) => !el.hasAttribute('disabled') && !el.closest('[hidden]'),
    );
  }

  function onDialogKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' || event.key === 'Esc') {
      event.preventDefault();
      event.stopPropagation();
      api.closePreferences();
      return;
    }
    if (event.key !== 'Tab') return;
    const list = focusables();
    if (list.length === 0) {
      event.preventDefault();
      return;
    }
    const first = list[0] as HTMLElement;
    const last = list[list.length - 1] as HTMLElement;
    const active = activeElement();
    const inside = !!active && !!dialog && dialog.contains(active) && active !== dialog;
    if (event.shiftKey && (!inside || active === first)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (!inside || active === last)) {
      event.preventDefault();
      first.focus();
    }
  }

  function sync(): void {
    if (banner) banner.hidden = !bannerVisible;
    if (overlay) overlay.hidden = !panelOpen;
    if (floatBtn) floatBtn.hidden = !floating || bannerVisible || panelOpen;
  }

  function render(): void {
    const active = activeElement();
    const focusKey = active instanceof HTMLElement && root.contains(active) ? active.getAttribute('data-k') : null;
    const lang = langObject();
    root.setAttribute('lang', lang.code);
    root.setAttribute('dir', lang.dir);
    root.textContent = '';
    banner = buildBanner();
    overlay = buildPanel();
    floatBtn = buildFloat();
    root.append(banner, overlay, floatBtn);
    sync();
    if (focusKey) root.querySelector<HTMLElement>(`[data-k="${focusKey}"]`)?.focus();
  }

  function setBanner(visible: boolean): void {
    if (bannerVisible === visible) return;
    bannerVisible = visible;
    sync();
    emit(visible ? 'show' : 'hide', { view: 'banner' });
  }

  /** The element that opened the panel. Finds it again when a language change rebuilt it. */
  function findOpener(): HTMLElement | null {
    if (opener && opener.isConnected) return opener;
    if (openerKey) return root.querySelector<HTMLElement>(`[data-k="${openerKey}"]`);
    return null;
  }

  function isUsable(el: HTMLElement | null): el is HTMLElement {
    if (!el || !el.isConnected) return false;
    if (root.contains(el) && el.closest('[hidden]')) return false;
    return true;
  }

  function closePanel(restoreFocus: boolean): void {
    if (!panelOpen) return;
    panelOpen = false;
    sync();
    if (restoreFocus) {
      const found = findOpener();
      const target = isUsable(found) ? found : floatBtn && !floatBtn.hidden ? floatBtn : null;
      target?.focus();
      opener = null;
      openerKey = null;
    }
    emit('hide', { view: 'preferences' });
  }

  /** After a choice the banner and panel close: keep focus somewhere sensible. */
  function restoreFocusAfterChoice(): void {
    const active = activeElement();
    const inside = active instanceof HTMLElement && root.contains(active);
    const found = findOpener();
    opener = null;
    openerKey = null;
    if (!inside || !(active as HTMLElement).closest('[hidden]')) return;
    if (isUsable(found)) found.focus();
    else if (floatBtn && !floatBtn.hidden) floatBtn.focus();
  }

  function mount(): void {
    if (destroyed || host.isConnected) return;
    (config.mount ?? document.body).append(host);
  }

  // ---- public API ----------------------------------------------------------

  const api: ConsentBarController = {
    show() {
      if (destroyed) return;
      setBanner(true);
    },
    hide() {
      if (destroyed) return;
      if (panelOpen) closePanel(false);
      setBanner(false);
    },
    openPreferences() {
      if (destroyed) return;
      if (!panelOpen) {
        const active = deepActiveElement();
        opener = active && active !== document.body ? active : null;
        openerKey = opener && root.contains(opener) ? opener.getAttribute('data-k') : null;
        draft = currentMap();
        // Rebuild only the panel, so the switches show the saved choice.
        const fresh = buildPanel();
        overlay?.replaceWith(fresh);
        overlay = fresh;
        panelOpen = true;
        sync();
        emit('show', { view: 'preferences' });
      }
      dialog?.focus();
    },
    closePreferences() {
      if (destroyed) return;
      closePanel(true);
    },
    getConsent: snapshot,
    hasConsent,
    acceptAll() {
      const next: Record<string, boolean> = {};
      for (const id of optionalIds) next[id] = true;
      return commit(next, 'given');
    },
    rejectAll() {
      const hadAny = stored !== null && optionalIds.some((id) => stored?.p[id] === true);
      return commit({}, hadAny ? 'withdrawn' : 'rejected');
    },
    update(choices) {
      if (!choices || typeof choices !== 'object') fail('update() needs an object like { analytics: true }.');
      const next = currentMap();
      for (const [id, value] of Object.entries(choices)) {
        if (!requiredIds.includes(id) && !optionalIds.includes(id)) fail(`unknown purpose id '${id}'.`);
        if (optionalIds.includes(id)) next[id] = value === true;
      }
      const before = currentMap();
      let action: ConsentAction;
      if (stored === null) {
        action = optionalIds.some((id) => next[id]) ? 'given' : 'rejected';
      } else {
        const granted = optionalIds.some((id) => !before[id] && next[id]);
        const removed = optionalIds.some((id) => before[id] && !next[id]);
        action = removed && !granted ? 'withdrawn' : 'updated';
      }
      return commit(next, action);
    },
    withdraw(purposeId) {
      const next = currentMap();
      if (purposeId === undefined) {
        for (const id of optionalIds) next[id] = false;
      } else {
        if (!requiredIds.includes(purposeId) && !optionalIds.includes(purposeId)) fail(`unknown purpose id '${purposeId}'.`);
        if (optionalIds.includes(purposeId)) next[purposeId] = false;
      }
      return commit(next, 'withdrawn');
    },
    reset() {
      const before = currentMap();
      const wasDecided = stored !== null;
      store.clear();
      stored = null;
      if (wasDecided) {
        const snap = snapshot();
        const changed = purposes.map((p) => p.id).filter((id) => before[id] !== snap.purposes[id]);
        emit('change', { consent: snap, changed });
        try {
          document.dispatchEvent(new CustomEvent('consentbar:change', { detail: { consent: snap, changed } }));
        } catch {
          /* ignore */
        }
      }
      if (!destroyed) setBanner(true);
    },
    setLanguage(code) {
      const match = matchLanguage(code);
      if (!match) fail(`the language '${code}' is not offered. Offered: ${languages.map((l) => l.code).join(', ')}.`);
      if (match === currentLang) return;
      currentLang = match;
      if (stored) {
        stored = { ...stored, l: currentLang };
        store.write(stored, Math.max(0, expiresAfterDays - (Date.now() - Date.parse(stored.t)) / DAY_MS));
      }
      if (!destroyed) render();
      emit('language', { language: currentLang, dir: langObject().dir });
    },
    getLanguage() {
      return currentLang;
    },
    on(event, listener) {
      if (typeof listener !== 'function') fail('on() needs a listener function.');
      let set = listeners[event] as Set<typeof listener> | undefined;
      if (!set) {
        set = new Set();
        (listeners as Record<string, Set<typeof listener>>)[event] = set;
      }
      set.add(listener);
      return () => {
        set?.delete(listener);
      };
    },
    getRecords() {
      return store.readRecords().map((r) => ({ ...r, purposes: { ...r.purposes } }));
    },
    exportRecords() {
      return JSON.stringify(store.readRecords(), null, 2);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      host.remove();
      fallbackStyle?.remove();
      for (const key of Object.keys(listeners) as ConsentBarEvent[]) delete listeners[key];
    },
  };

  // ---- start ---------------------------------------------------------------

  render();
  if (document.body || config.mount) mount();
  runGate();
  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      () => {
        mount();
        runGate();
      },
      { once: true },
    );
  }
  if (stored === null && config.autoShow !== false) setBanner(true);
  else sync();

  return api;
}
