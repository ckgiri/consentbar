import type { ConsentBarController } from './types';

/**
 * Returns a function that tells if a purpose has consent. Pass it to another
 * library that asks "may I use this purpose?", for example crumbjar:
 *
 * @example
 * import { setConsentChecker } from 'crumbjar'
 * setConsentChecker(consentChecker(bar))
 */
export function consentChecker(controller: ConsentBarController): (purpose: string) => boolean {
  if (!controller || typeof controller.hasConsent !== 'function') {
    throw new TypeError('consentbar: consentChecker() needs the object returned by createConsentBar().');
  }
  return (purpose: string) => controller.hasConsent(purpose);
}

export type {
  ConsentAction,
  ConsentBarConfig,
  ConsentBarController,
  ConsentBarEvent,
  ConsentBarEventMap,
  ConsentRecord,
  ConsentSnapshot,
  LocalizedList,
  LocalizedText,
  NoticeDetails,
  Purpose,
} from './types';
export type { ConsentBarLanguage, ConsentBarLanguageInput, ConsentBarTexts, TextKey } from './texts';
export { TEXT_KEYS } from './texts';
