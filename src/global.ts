// Entry for the script-tag build (dist/consentbar.global.js). It defines window.ConsentBar.
import { createConsentBar } from './index';
import type { ConsentBarConfig, ConsentBarController } from './types';

/** Creates the consent bar. Same as `createConsentBar()`. */
export function init(config: ConsentBarConfig): ConsentBarController {
  return createConsentBar(config);
}

export { createConsentBar };
export { consentChecker } from './shared';
export { allLanguages } from './languages/index';
