import type { ConsentBarLanguage, ConsentBarLanguageInput, ConsentBarTexts } from './texts';

/**
 * Text in one language, or in several. With an object, the key is a language
 * code: `{ en: 'Analytics', hi: 'विश्लेषण' }`. When the current language is
 * missing, English is used, then the first value.
 */
export type LocalizedText = string | Readonly<Record<string, string>>;

/** A list in one language, or one list per language code. */
export type LocalizedList = readonly string[] | Readonly<Record<string, readonly string[]>>;

/** One reason for which you use personal data. The user gives or refuses consent per purpose. */
export interface Purpose {
  /**
   * A short, stable id, for example `'analytics'`. Use letters, digits, `_` and `-`.
   * The same id goes in `data-consent` attributes and in `hasConsent()`.
   */
  id: string;
  /** Name of the purpose, shown in the preferences panel. */
  title: LocalizedText;
  /** What you do with the data and why. Keep it short and plain. */
  description: LocalizedText;
  /**
   * `true` for a purpose the service cannot work without. It is always on and
   * cannot be switched off. Default `false`.
   */
  required?: boolean;
  /** The personal data used for this purpose, for example `['Email address', 'Pages visited']`. */
  dataItems?: LocalizedList;
}

/** The details a DPDP notice must give. Shown in the preferences panel. */
export interface NoticeDetails {
  /** Name of your organisation (the Data Fiduciary). */
  fiduciaryName: string;
  /** Link to your full privacy policy. */
  privacyPolicyUrl: string;
  /**
   * Email address of your grievance officer or Data Protection Officer. A
   * `https://` link to a grievance form also works.
   */
  contactEmail: string;
  /**
   * Link to the Data Protection Board of India complaint page. When it is not
   * set, the link is not shown.
   */
  boardComplaintUrl?: string;
}

/** What happened in a consent event. */
export type ConsentAction = 'given' | 'withdrawn' | 'updated' | 'rejected';

/**
 * Proof of one consent event. The fields follow the ideas of ISO/IEC TS 27560
 * (consent record information structure).
 */
export interface ConsentRecord {
  /** A random UUID for this record. */
  recordId: string;
  /** When the event happened, as an ISO 8601 string in UTC. */
  timestamp: string;
  /** What the user did. */
  action: ConsentAction;
  /** The state of every purpose after the event. `true` means consent is given. */
  purposes: Record<string, boolean>;
  /** The `version` of the notice the user saw. */
  noticeVersion: string;
  /** The language the notice was shown in. */
  language: string;
  /** The browser user agent. Only present with `recordUserAgent: true`. */
  userAgent?: string;
}

/** The current consent state. */
export interface ConsentSnapshot {
  /** `true` when the user has made a choice that is still valid for this notice version. */
  decided: boolean;
  /** Every purpose id with `true` (allowed) or `false`. Required purposes are always `true`. */
  purposes: Record<string, boolean>;
  /** The notice version from the config. */
  noticeVersion: string;
  /** When the user made the choice, or `null` before a choice. */
  timestamp: string | null;
  /** Id of the record of the last choice, or `null` before a choice. */
  recordId: string | null;
  /** The current interface language. */
  language: string;
}

/** The payload passed to each event listener. */
export interface ConsentBarEventMap {
  /** The user (or your code) saved a choice. Fires for every saved choice. */
  consent: { consent: ConsentSnapshot; record: ConsentRecord };
  /** The consent state changed. `changed` lists the purpose ids whose value changed. */
  change: { consent: ConsentSnapshot; changed: string[] };
  /** Consent was withdrawn for the purposes in `purposes`. */
  withdraw: { consent: ConsentSnapshot; purposes: string[]; record: ConsentRecord };
  /** The banner or the preferences panel was shown. */
  show: { view: 'banner' | 'preferences' };
  /** The banner or the preferences panel was hidden. */
  hide: { view: 'banner' | 'preferences' };
  /** The interface language changed. */
  language: { language: string; dir: 'ltr' | 'rtl' };
}

/** The name of an event. */
export type ConsentBarEvent = keyof ConsentBarEventMap;

/** Options for `createConsentBar()`. Only `purposes` and `notice` are required. */
export interface ConsentBarConfig {
  /** The purposes you ask consent for. Add your essential purpose with `required: true`. */
  purposes: readonly Purpose[];
  /** Your notice details: organisation name, privacy policy, grievance contact. */
  notice: NoticeDetails;
  /**
   * Version of your notice. When it changes, every user is asked again.
   * Default `'1'`.
   */
  version?: string | number;
  /** Days until a choice expires and the user is asked again. Default `365`. */
  expiresAfterDays?: number;
  /**
   * The first interface language. Default: the browser language when it is
   * offered, otherwise `'en'`. A language the user picked earlier wins.
   */
  language?: string;
  /**
   * Languages to offer in the switcher: built-in codes like `'hi'`, or language
   * objects you import. Default: every built-in language.
   */
  languages?: ReadonlyArray<string | ConsentBarLanguage | ConsentBarLanguageInput>;
  /** Your own texts per language code: `{ en: { acceptAll: 'Allow all' } }`. */
  texts?: Readonly<Record<string, Partial<ConsentBarTexts>>>;
  /** Where to keep the choice. Default `'cookie'`. */
  storage?: 'cookie' | 'localStorage';
  /** Name of the cookie (or localStorage key). Default `'consentbar'`. */
  cookieName?: string;
  /** `Domain` attribute of the cookie, to share it with subdomains. Default: not set. */
  cookieDomain?: string;
  /** Where the banner appears. Default `'bottom'`. */
  position?: 'bottom' | 'top' | 'center';
  /** Colour theme. `'auto'` follows the system setting. Default `'auto'`. */
  theme?: 'light' | 'dark' | 'auto';
  /**
   * CSS custom properties to set, for example `{ '--consentbar-accent': '#0a7' }`.
   * See the README for the full list.
   */
  cssVars?: Readonly<Record<string, string>>;
  /**
   * The small button that reopens the preferences panel after a choice.
   * `false` hides it. Default `true` (bottom left).
   */
  floatingButton?: boolean | 'left' | 'right';
  /** Show the banner when there is no valid choice. Default `true`. */
  autoShow?: boolean;
  /** Turn on `<script type="text/plain" data-consent>` and `<iframe data-consent>` gating. Default `true`. */
  gateScripts?: boolean;
  /** URL that receives each consent record as a JSON `POST`. Default: not set. */
  recordEndpoint?: string;
  /** Add the browser user agent to each record. Default `false`. */
  recordUserAgent?: boolean;
  /** Called after every saved choice. */
  onConsent?: (consent: ConsentSnapshot, record: ConsentRecord) => void;
  /** Element to add the interface to. Default `document.body`. */
  mount?: HTMLElement;
}

/** The object returned by `createConsentBar()`. */
export interface ConsentBarController {
  /** Shows the banner. */
  show(): void;
  /** Hides the banner and the preferences panel. */
  hide(): void;
  /** Opens the preferences panel. Focus moves into it. */
  openPreferences(): void;
  /** Closes the preferences panel without saving. Focus returns to where it was. */
  closePreferences(): void;
  /** Returns the current consent state. */
  getConsent(): ConsentSnapshot;
  /** Returns `true` when the purpose is allowed. Required purposes always return `true`. */
  hasConsent(purposeId: string): boolean;
  /** Gives consent for every purpose and saves it. */
  acceptAll(): ConsentRecord;
  /** Refuses every purpose that is not required and saves it. */
  rejectAll(): ConsentRecord;
  /**
   * Changes some purposes and saves the result: `update({ analytics: true })`.
   * Values for required purposes are ignored. Unknown ids throw a `TypeError`.
   */
  update(choices: Readonly<Record<string, boolean>>): ConsentRecord;
  /** Withdraws consent for one purpose, or for every purpose that is not required. */
  withdraw(purposeId?: string): ConsentRecord;
  /** Forgets the saved choice (records are kept) and shows the banner again. */
  reset(): void;
  /** Changes the interface language. Throws a `TypeError` for a language that is not offered. */
  setLanguage(code: string): void;
  /** Returns the current interface language code. */
  getLanguage(): string;
  /** Listens to an event. Returns a function that removes the listener. */
  on<E extends ConsentBarEvent>(event: E, listener: (detail: ConsentBarEventMap[E]) => void): () => void;
  /** Returns the consent records kept in this browser, oldest first (at most 50). */
  getRecords(): ConsentRecord[];
  /** Returns the records kept in this browser as a JSON string. */
  exportRecords(): string;
  /** Removes the interface and all listeners. The saved choice stays. */
  destroy(): void;
}
