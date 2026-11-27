import { createController } from './controller';
import { allLanguages } from './languages/index';
import type { ConsentBarConfig, ConsentBarController } from './types';

/**
 * Creates the consent banner and preferences panel, and returns a controller.
 * All 23 built-in languages are available. For a smaller bundle, import from
 * `consentbar/core` and pass only the languages you need.
 *
 * Must run in a browser. On the server it throws an error.
 *
 * @example
 * const bar = createConsentBar({
 *   purposes: [
 *     { id: 'essential', title: 'Essential', description: 'Login and security.', required: true },
 *     { id: 'analytics', title: 'Analytics', description: 'Count visits to improve the site.' },
 *   ],
 *   notice: { fiduciaryName: 'Example Pvt Ltd', privacyPolicyUrl: '/privacy', contactEmail: 'grievance@example.in' },
 * })
 * bar.hasConsent('analytics') // => false until the user agrees
 */
export function createConsentBar(config: ConsentBarConfig): ConsentBarController {
  return createController(config, allLanguages);
}

export { consentChecker, TEXT_KEYS } from './shared';
export type * from './shared';
export * from './languages/index';
