/**
 * Every piece of interface text that consentbar shows. Your purpose titles,
 * descriptions and data items come from your own config, not from here.
 */
export interface ConsentBarTexts {
  /** Heading of the banner. */
  bannerTitle: string;
  /** Short explanation in the banner. */
  bannerText: string;
  /** Button that gives consent for every purpose. */
  acceptAll: string;
  /** Button that refuses every purpose that is not required. */
  rejectAll: string;
  /** Button that opens the preferences panel. */
  choose: string;
  /** Heading of the preferences panel. */
  preferencesTitle: string;
  /** Short explanation at the top of the preferences panel. */
  preferencesText: string;
  /** Button that saves the switches in the preferences panel. */
  save: string;
  /** Label of the button that closes the preferences panel. */
  close: string;
  /** Shown next to required purposes, which cannot be switched off. */
  alwaysOn: string;
  /** Label before the list of data items of a purpose. */
  dataUsed: string;
  /** Heading of the notice details section in the preferences panel. */
  noticeTitle: string;
  /** Label for the name of the organisation that decides how data is used. */
  fiduciary: string;
  /** Text of the privacy policy link. */
  privacyPolicy: string;
  /** Explains how to withdraw consent. */
  withdrawHelp: string;
  /** Label for the grievance or Data Protection Officer contact. */
  grievance: string;
  /** Text of the link to the Data Protection Board complaint page. */
  board: string;
  /** Label of the language switcher. */
  language: string;
  /** Label of the floating button that reopens the preferences panel. */
  privacyChoices: string;
}

/** The name of one interface text, for example `'acceptAll'`. */
export type TextKey = keyof ConsentBarTexts;

/** Every key of {@link ConsentBarTexts}, in display order. */
export const TEXT_KEYS: readonly TextKey[] = [
  'bannerTitle',
  'bannerText',
  'acceptAll',
  'rejectAll',
  'choose',
  'preferencesTitle',
  'preferencesText',
  'save',
  'close',
  'alwaysOn',
  'dataUsed',
  'noticeTitle',
  'fiduciary',
  'privacyPolicy',
  'withdrawHelp',
  'grievance',
  'board',
  'language',
  'privacyChoices',
];

/** A complete language for the interface. All built-in languages have this shape. */
export interface ConsentBarLanguage {
  /** Language code, for example `'hi'`. Used for the `lang` attribute. */
  code: string;
  /** The language name in that language, for example `'हिन्दी'`. Shown in the switcher. */
  name: string;
  /** The language name in English, for example `'Hindi'`. */
  englishName: string;
  /** Text direction. `'rtl'` for Urdu, Kashmiri and Sindhi. */
  dir: 'ltr' | 'rtl';
  /** The interface texts. */
  texts: ConsentBarTexts;
}

/**
 * A language you add yourself. Missing texts fall back to the built-in
 * language with the same code, then to English.
 */
export interface ConsentBarLanguageInput {
  /** Language code, for example `'fr'`. */
  code: string;
  /** The language name in that language. Shown in the switcher. */
  name: string;
  /** The language name in English. Defaults to `name`. */
  englishName?: string;
  /** Text direction. Defaults to `'ltr'`. */
  dir?: 'ltr' | 'rtl';
  /** The interface texts. Any text you leave out uses the fallback. */
  texts: Partial<ConsentBarTexts>;
}
