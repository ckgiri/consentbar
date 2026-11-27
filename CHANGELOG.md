# Changelog

All notable changes to this package are documented here. This project follows [Semantic Versioning](https://semver.org/).

## 1.2.0 - Unreleased

Documentation only. No code or behavior changes.

- README: the "Related packages" section now lists all three packages (consentbar, react-consent-bar and next-consent-bar), with links to the live demo and the About page. react-consent-bar and next-consent-bar have the same section, so each one links to the others.

## 1.1.0 - 2026-11-28

New: read consent on the server. No changes to the banner.

- `consentbar/server` with `readConsent(source, options?)` and `hasConsent(consent, id)`. It reads the saved choice from a `Cookie` header string, a `Request`, a `Headers` object, a Node.js or Express request, or Next.js `await cookies()`. It has no browser code, so it works in Node.js, Express, Next.js, Remix, Astro, Nuxt and edge runtimes.
- The banner and `readConsent()` share the same code for the saved format and for when a choice still counts (notice version, expiry and new purposes), so they always agree.
- README: React and Next.js users are pointed to the new `react-consent-bar` and `next-consent-bar` packages. New sections: "Read consent on the server" and "Related packages".
- README: link to the [live demo](https://ckgiri.github.io/consentbar/).
- `homepage` in `package.json` now points to the live demo, so the npm page links to it. The GitHub link is still under "Repository".
- Keywords: `react`, `nextjs` and `ssr`.

## 1.0.0 - 2026-11-27

First release.

- `createConsentBar(config)` shows a consent banner and a preferences panel, and returns a controller with `show()`, `hide()`, `openPreferences()`, `closePreferences()`, `getConsent()`, `hasConsent()`, `acceptAll()`, `rejectAll()`, `update()`, `withdraw()`, `reset()`, `setLanguage()`, `getLanguage()`, `on()`, `getRecords()`, `exportRecords()` and `destroy()`.
- Consent per purpose, with titles, descriptions and data items in one or many languages. Required purposes are always on.
- Three buttons of the same size and style in the banner: "Accept all", "Reject all" and "Choose".
- A floating "Privacy choices" button that reopens the panel, so withdrawal is one click away.
- DPDP notice details in the panel: organisation name, privacy policy, grievance contact, how to withdraw, and a Data Protection Board link.
- English and the 22 languages of the Eighth Schedule, with a language switcher. Right-to-left layout for Urdu, Kashmiri and Sindhi. Each language is its own module, and `consentbar/core` includes only English.
- Asks again when the notice `version` changes, when a purpose is added, or after `expiresAfterDays` (default 365).
- Choice saved in a cookie (`SameSite=Lax`, `Path=/`, `Secure` on HTTPS) or in localStorage.
- Consent records inspired by ISO/IEC TS 27560. The last 50 are kept in the browser, and each can be sent to `recordEndpoint` with `sendBeacon()` or `fetch()`.
- Script and iframe gating with `data-consent`.
- Events `consent`, `change`, `withdraw`, `show`, `hide` and `language`, and the DOM event `consentbar:change`.
- `consentChecker(controller)` for libraries such as crumbjar.
- Accessible dialog with focus trap, `Escape` and focus return, real switches, WCAG AA colours in light and dark, and reduced motion.
- Shadow DOM style isolation, CSS custom properties, light, dark and auto themes.
- Script-tag build `dist/consentbar.global.js` that defines `window.ConsentBar`.
- Safe to import on the server. `createConsentBar()` throws a clear error there.
- ESM + CommonJS, TypeScript types, zero dependencies.
