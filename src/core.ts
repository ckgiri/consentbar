import { createController } from './controller';
import { en } from './languages/en';
import type { ConsentBarConfig, ConsentBarController } from './types';

/**
 * Same as `createConsentBar()` from `consentbar`, but only English is built in.
 * Import the other languages you need and pass them in `languages`:
 *
 * @example
 * import { createConsentBar } from 'consentbar/core'
 * import { hi } from 'consentbar/languages/hi'
 * createConsentBar({ ...config, languages: ['en', hi] })
 */
export function createConsentBar(config: ConsentBarConfig): ConsentBarController {
  return createController(config, [en]);
}

export { consentChecker, TEXT_KEYS } from './shared';
export type * from './shared';
export { en } from './languages/en';
