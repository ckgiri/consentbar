# consentbar

A consent banner and preferences panel for India's DPDP Act, with consent per purpose, easy withdrawal and 23 languages.

[![npm version](https://img.shields.io/npm/v/consentbar.svg)](https://www.npmjs.com/package/consentbar) [![bundle size](https://img.shields.io/bundlephobia/minzip/consentbar)](https://bundlephobia.com/package/consentbar) [![license](https://img.shields.io/npm/l/consentbar.svg)](LICENSE)

`consentbar` shows a banner that asks users for consent, and a panel where they can choose each purpose one by one. It is built for India's Digital Personal Data Protection (DPDP) Act, 2023 and the DPDP Rules, 2025: consent is asked per purpose, the notice can be shown in English or any of the 22 languages of the Eighth Schedule, and withdrawing consent is as easy as giving it. It also works for GDPR-style cookie consent. It helps you meet DPDP consent requirements, but it does not make your site compliant by itself. This README is not legal advice.

## Screenshots

The banner, with "Accept all", "Reject all" and "Choose" shown as equal buttons:

![consentbar banner in English on a desktop screen](https://raw.githubusercontent.com/ckgiri/consentbar/main/docs/screenshots/banner-english-desktop.png)

The preferences panel, with one switch per purpose, the data each purpose uses and the notice details:

<img src="https://raw.githubusercontent.com/ckgiri/consentbar/main/docs/screenshots/preferences-english-desktop.png" alt="consentbar preferences panel in English" width="480">

On a phone, in Hindi, and in Urdu with the dark theme. Urdu, Kashmiri and Sindhi are shown right to left:

<p>
  <img src="https://raw.githubusercontent.com/ckgiri/consentbar/main/docs/screenshots/banner-hindi-mobile.png" alt="consentbar banner in Hindi on a phone" width="300">
  <img src="https://raw.githubusercontent.com/ckgiri/consentbar/main/docs/screenshots/preferences-urdu-dark-mobile.png" alt="consentbar preferences panel in Urdu with the dark theme on a phone" width="300">
</p>

## Features

- **Consent per purpose**: one switch per purpose, with a title, a description and the data it uses. Switches start off.
- **Reject is as easy as accept**: "Accept all", "Reject all" and "Choose" are three buttons of the same size and style.
- **Easy withdrawal**: a small "Privacy choices" button stays on the page, so the preferences panel is always one click away.
- **DPDP notice details**: the panel shows your organisation name, privacy policy, grievance contact, how to withdraw, and a link to complain to the Data Protection Board.
- **23 languages**: English and the 22 languages of the Eighth Schedule, each listed by its own name. Urdu, Kashmiri and Sindhi are shown right to left. Import only the languages you need.
- **Asks again** when your notice version changes, when you add a purpose, or after 365 days.
- **Consent records**: every choice creates a record (ideas from ISO/IEC TS 27560). The last 50 are kept in the browser, and each can be sent to your server.
- **Blocks scripts and iframes** until their purpose has consent: `<script type="text/plain" data-consent="analytics">`.
- **Accessible**: real switches, a focus-trapped dialog, `Escape` to close, visible focus rings, WCAG AA colours in light and dark, reduced motion. Works at 320 pixels wide.
- **Style isolation**: renders in a Shadow DOM, so your site CSS cannot break it. No external fonts, no network requests unless you set `recordEndpoint`.
- **Works everywhere**: plain HTML, WordPress, React, Next.js, Vue. Zero dependencies, ESM and CommonJS, TypeScript types, and a script-tag build for CDNs. About 19 KB gzipped with all languages, about 9 KB with `consentbar/core` and English only.

## Installation

```sh
npm install consentbar
```

```sh
pnpm add consentbar
yarn add consentbar
bun add consentbar
```

Or load it from a CDN with one `<script>` tag. It defines `window.ConsentBar`:

```html
<script src="https://cdn.jsdelivr.net/npm/consentbar@1/dist/consentbar.global.js"></script>
<!-- or -->
<script src="https://unpkg.com/consentbar@1/dist/consentbar.global.js"></script>
```

## Quick start

With a bundler:

```js
import { createConsentBar } from 'consentbar'

const bar = createConsentBar({
  purposes: [
    { id: 'essential', title: 'Essential', description: 'Keeps you signed in and protects your account.', required: true },
    { id: 'analytics', title: 'Analytics', description: 'Counts visits so we can improve the site.', dataItems: ['Pages visited', 'Device type'] },
  ],
  notice: {
    fiduciaryName: 'Example Pvt Ltd',
    privacyPolicyUrl: 'https://example.in/privacy',
    contactEmail: 'grievance@example.in',
    boardComplaintUrl: 'https://www.dpb.gov.in/',
  },
})

bar.hasConsent('analytics')   // => false until the user agrees
bar.on('change', ({ consent }) => console.log(consent.purposes))
```

With a script tag:

```html
<script src="https://cdn.jsdelivr.net/npm/consentbar@1/dist/consentbar.global.js"></script>
<script>
  const bar = ConsentBar.init({
    purposes: [
      { id: 'essential', title: 'Essential', description: 'Keeps you signed in.', required: true },
      { id: 'analytics', title: 'Analytics', description: 'Counts visits.' },
    ],
    notice: {
      fiduciaryName: 'Example Pvt Ltd',
      privacyPolicyUrl: '/privacy',
      contactEmail: 'grievance@example.in',
    },
  })
</script>
```

The banner appears when the user has not made a choice yet. After a choice, it hides and the "Privacy choices" button appears.

## Table of contents

- [Usage](#usage)
  - [Define your purposes](#define-your-purposes)
  - [Show your notice details](#show-your-notice-details)
  - [Choose languages](#choose-languages)
  - [Load scripts only after consent](#load-scripts-only-after-consent)
  - [Let users withdraw consent](#let-users-withdraw-consent)
  - [Ask again when your notice changes](#ask-again-when-your-notice-changes)
  - [Save consent records on your server](#save-consent-records-on-your-server)
  - [React to changes](#react-to-changes)
  - [Use it with React or Next.js](#use-it-with-react-or-nextjs)
  - [Use it with WordPress or plain HTML](#use-it-with-wordpress-or-plain-html)
  - [Change the look](#change-the-look)
  - [Use it with crumbjar](#use-it-with-crumbjar)
- [API](#api)
- [DPDP checklist](#dpdp-checklist)
- [Comparison](#comparison)
- [Migrating from vanilla-cookieconsent](#migrating-from-vanilla-cookieconsent)
- [Notes and limitations](#notes-and-limitations)
- [Requirements](#requirements)
- [License](#license)

## Usage

### Define your purposes

A purpose is one reason for which you use personal data. Ask for consent per purpose, not per cookie.

```js
const bar = createConsentBar({
  purposes: [
    {
      id: 'essential',
      title: 'Essential',
      description: 'Keeps you signed in and protects your account.',
      required: true,               // always on, cannot be switched off
      dataItems: ['Session ID'],
    },
    {
      id: 'analytics',
      title: { en: 'Analytics', hi: 'विश्लेषण' },
      description: { en: 'Counts visits so we can improve the site.', hi: 'विज़िट गिनता है ताकि हम साइट को बेहतर बना सकें।' },
      dataItems: { en: ['Pages visited', 'Device type'], hi: ['देखे गए पेज', 'डिवाइस का प्रकार'] },
    },
    { id: 'marketing', title: 'Marketing', description: 'Shows offers based on what you looked at.' },
  ],
  notice: { fiduciaryName: 'Example Pvt Ltd', privacyPolicyUrl: '/privacy', contactEmail: 'grievance@example.in' },
})
```

- `id` is used in `hasConsent()`, in `data-consent` attributes and in records. Use letters, digits, `_` and `-`.
- `title`, `description` and `dataItems` can be one value, or one value per language code. A missing language falls back to English, then to the first value.
- `required: true` is for purposes the service cannot work without. Such a purpose is shown as "Always on" and always returns `true` from `hasConsent()`. Under the DPDP Act, processing that does not need consent is a "legitimate use". Decide this with your legal adviser.
- Optional purposes are off until the user turns them on. There are no pre-ticked boxes.

### Show your notice details

A DPDP notice must say how to withdraw consent, how to raise a grievance and how to complain to the Data Protection Board. Pass these in `notice`. The preferences panel shows them under "About this notice":

```js
notice: {
  fiduciaryName: 'Example Pvt Ltd',              // your organisation
  privacyPolicyUrl: 'https://example.in/privacy',
  contactEmail: 'grievance@example.in',          // grievance officer or DPO (or an https:// form link)
  boardComplaintUrl: 'https://www.dpb.gov.in/',  // optional
}
```

The panel also shows a short text on how to withdraw consent, and your notice `version`.

### Choose languages

All 23 languages are built in. The first language is picked in this order:

1. The language the user chose earlier (saved with their choice).
2. The `language` option.
3. The browser language (`navigator.languages`), for example `hi-IN` becomes `hi`.
4. English.

Offer only some languages in the switcher:

```js
createConsentBar({ ...config, languages: ['en', 'hi', 'ta', 'ur'] })
```

| Code | Language | Name shown | Code | Language | Name shown |
|---|---|---|---|---|---|
| `en` | English | English | `ml` | Malayalam | മലയാളം |
| `as` | Assamese | অসমীয়া | `mni` | Manipuri | মৈতৈলোন্ |
| `bn` | Bengali | বাংলা | `mr` | Marathi | मराठी |
| `brx` | Bodo | बड़ो | `ne` | Nepali | नेपाली |
| `doi` | Dogri | डोगरी | `or` | Odia | ଓଡ଼ିଆ |
| `gu` | Gujarati | ગુજરાતી | `pa` | Punjabi | ਪੰਜਾਬੀ |
| `hi` | Hindi | हिन्दी | `sa` | Sanskrit | संस्कृतम् |
| `kn` | Kannada | ಕನ್ನಡ | `sat` | Santali | ᱥᱟᱱᱛᱟᱲᱤ |
| `ks` | Kashmiri (right to left) | کٲشُر | `sd` | Sindhi (right to left) | سنڌي |
| `kok` | Konkani | कोंकणी | `ta` | Tamil | தமிழ் |
| `mai` | Maithili | मैथिली | `te` | Telugu | తెలుగు |
| | | | `ur` | Urdu (right to left) | اردو |

The interface sets the `lang` and `dir` attributes. For Urdu, Kashmiri and Sindhi the whole layout flips to right to left.

**Import only the languages you need.** `consentbar` includes all languages. `consentbar/core` includes only English, and you add the others yourself. This makes the bundle about half the size:

```js
import { createConsentBar } from 'consentbar/core'
import { hi } from 'consentbar/languages/hi'
import { ta } from 'consentbar/languages/ta'

createConsentBar({ ...config, languages: ['en', hi, ta] })
```

**Change any text.** Use `texts` with a language code. Texts you leave out stay as they are:

```js
createConsentBar({
  ...config,
  texts: {
    en: { acceptAll: 'Allow all', bannerTitle: 'Your data, your choice' },
    hi: { acceptAll: 'सभी की अनुमति दें' },
  },
})
```

**Add a language.** Pass an object. Missing texts fall back to English:

```js
createConsentBar({
  ...config,
  languages: ['en', { code: 'fr', name: 'Français', texts: { acceptAll: 'Tout accepter', rejectAll: 'Tout refuser' } }],
})
```

The text keys are listed in [ConsentBarTexts](#languages-and-texts).

### Load scripts only after consent

Change the `type` of a script to `text/plain` and add `data-consent` with the purpose id. The browser does not run it. consentbar turns it into a real script when that purpose has consent, on page load and whenever consent changes:

```html
<!-- External script -->
<script type="text/plain" data-consent="analytics" src="https://www.googletagmanager.com/gtag/js?id=G-XXXX" async></script>

<!-- Inline script -->
<script type="text/plain" data-consent="analytics">
  window.dataLayer = window.dataLayer || []
  function gtag() { dataLayer.push(arguments) }
  gtag('js', new Date())
  gtag('config', 'G-XXXX')
</script>

<!-- A module script: put the real type in data-type -->
<script type="text/plain" data-type="module" data-consent="marketing" src="/js/offers.js"></script>

<!-- Needs two purposes -->
<script type="text/plain" data-consent="analytics marketing" src="/js/ads.js"></script>

<!-- Iframe: use data-src instead of src -->
<iframe data-consent="marketing" data-src="https://www.youtube-nocookie.com/embed/VIDEO_ID" title="Video"></iframe>
```

Other attributes, like `id`, `async` and `nonce`, are kept. A script runs only once. To turn this off, set `gateScripts: false`.

A script that already ran cannot be stopped when consent is withdrawn. If that matters, reload the page or use the script's own opt-out:

```js
bar.on('withdraw', ({ purposes }) => {
  if (purposes.includes('analytics')) location.reload()
})
```

### Let users withdraw consent

Withdrawal must be as easy as giving consent. consentbar helps in three ways:

- The floating "Privacy choices" button opens the panel with one click. In the panel, "Reject all" withdraws everything.
- You can open the panel from your own link, for example in your footer:

  ```html
  <a href="#" onclick="bar.openPreferences(); return false">Privacy choices</a>
  ```

- You can withdraw from code, for example from an account settings page:

  ```js
  bar.withdraw('marketing')   // one purpose
  bar.withdraw()              // every purpose that is not required
  ```

Each withdrawal creates a record with `action: 'withdrawn'` and fires the `withdraw` event. Move the floating button with `floatingButton: 'right'`, or hide it with `floatingButton: false` if you show your own link on every page.

### Ask again when your notice changes

Set `version` to the version of your notice. When you change it, every user sees the banner again, and their old choice no longer counts:

```js
createConsentBar({ ...config, version: '2026-11' })
```

Users are also asked again:

- after `expiresAfterDays` (default 365),
- when you add a new purpose that is not required.

Until they choose again, `hasConsent()` returns `false` for every purpose that is not required.

### Save consent records on your server

Every choice creates a record:

```js
{
  recordId: '3b1f8c9e-6a2d-4c1e-9b7a-2f0e5d4c3b2a',
  timestamp: '2026-11-27T10:15:00.000Z',
  action: 'given',              // 'given' | 'withdrawn' | 'updated' | 'rejected'
  purposes: { essential: true, analytics: true, marketing: false },
  noticeVersion: '2026-11',
  language: 'hi',
  // userAgent: '...'           // only with recordUserAgent: true
}
```

The browser keeps the last 50 records. Read them with `getRecords()` or `exportRecords()` (a JSON string). These copies live in the user's browser and can be deleted by the user, so they are not enough as proof. To keep proof, set `recordEndpoint`. Each record is sent as a JSON `POST` with `navigator.sendBeacon()`, or with `fetch()` and `keepalive` when that fails:

```js
createConsentBar({ ...config, recordEndpoint: '/api/consent-records' })
```

A small Express handler:

```js
app.post('/api/consent-records', express.json(), async (req, res) => {
  const { recordId, timestamp, action, purposes, noticeVersion, language } = req.body
  await db.consentRecords.insert({ recordId, timestamp, action, purposes, noticeVersion, language, receivedAt: new Date() })
  res.sendStatus(204)
})
```

The record has no user id. If you want to link it to a signed-in user, do it on the server from the session cookie. For an endpoint on another domain, allow it with CORS.

### React to changes

```js
bar.on('consent', ({ consent, record }) => {
  // every saved choice
})
bar.on('change', ({ consent, changed }) => {
  if (changed.includes('analytics') && consent.purposes.analytics) startAnalytics()
})
const off = bar.on('withdraw', ({ purposes }) => console.log('withdrawn:', purposes))
off()   // remove the listener
```

Code that cannot import the module can listen on `document`:

```js
document.addEventListener('consentbar:change', (event) => {
  console.log(event.detail.consent.purposes)
})
```

### Use it with React or Next.js

Create the bar once, in the browser. In Next.js App Router, put it in a client component and add it to your root layout:

```jsx
'use client'
import { useEffect } from 'react'
import { createConsentBar } from 'consentbar'

export function ConsentBar() {
  useEffect(() => {
    const bar = createConsentBar({
      purposes: [
        { id: 'essential', title: 'Essential', description: 'Keeps you signed in.', required: true },
        { id: 'analytics', title: 'Analytics', description: 'Counts visits.' },
      ],
      notice: { fiduciaryName: 'Example Pvt Ltd', privacyPolicyUrl: '/privacy', contactEmail: 'grievance@example.in' },
    })
    window.consentBar = bar
    return () => bar.destroy()
  }, [])
  return null
}
```

Importing consentbar on the server is safe: it does not touch `window` or `document`. Calling `createConsentBar()` on the server throws an error that says so. Call it in `useEffect()` (React), `onMounted()` (Vue) or another browser-only place.

### Use it with WordPress or plain HTML

Add the script-tag build to your theme, for example in `header.php` or with a plugin that inserts code into `<head>`:

```html
<script src="https://cdn.jsdelivr.net/npm/consentbar@1/dist/consentbar.global.js"></script>
<script>
  window.consentBar = ConsentBar.init({
    purposes: [
      { id: 'essential', title: 'Essential', description: 'Keeps you signed in.', required: true },
      { id: 'analytics', title: 'Analytics', description: 'Counts visits.' },
    ],
    notice: {
      fiduciaryName: 'Example Pvt Ltd',
      privacyPolicyUrl: '/privacy-policy/',
      contactEmail: 'grievance@example.in',
    },
  })
</script>
```

It can run in `<head>`: the interface is added when `<body>` is ready. Then change your tracking scripts to `type="text/plain" data-consent="analytics"` as shown in [Load scripts only after consent](#load-scripts-only-after-consent). For production, pin an exact version in the URL, for example `consentbar@1.0.0`.

`window.ConsentBar` has `init()`, `createConsentBar()`, `consentChecker()` and `allLanguages`.

### Change the look

```js
createConsentBar({
  ...config,
  position: 'bottom',    // 'bottom' | 'top' | 'center'
  theme: 'auto',         // 'light' | 'dark' | 'auto' (follows the system)
  cssVars: {
    '--consentbar-accent': '#0f766e',
    '--consentbar-radius': '6px',
    '--consentbar-font': 'Inter, system-ui, sans-serif',
  },
})
```

You can also set the variables in your own CSS. They pass into the Shadow DOM:

```css
#consentbar { --consentbar-accent: #0f766e; }
@media (prefers-color-scheme: dark) {
  #consentbar { --consentbar-accent: #5eead4; --consentbar-accent-text: #042f2e; }
}
```

| Variable | Light default | Dark default | Used for |
|---|---|---|---|
| `--consentbar-bg` | `#ffffff` | `#1c1c1f` | Background, switch knob |
| `--consentbar-text` | `#1a1a1a` | `#f2f2f2` | Text |
| `--consentbar-muted` | `#474747` | `#c8c8cc` | Descriptions and labels |
| `--consentbar-accent` | `#1d4ed8` | `#8ab4ff` | Buttons, switches that are on |
| `--consentbar-accent-text` | `#ffffff` | `#0b1a33` | Button text |
| `--consentbar-link` | `#1d4ed8` | `#8ab4ff` | Links, floating button icon |
| `--consentbar-border` | `#767676` | `#8e8e93` | Borders |
| `--consentbar-divider` | `#d4d4d8` | `#3a3a40` | Lines between sections |
| `--consentbar-surface` | `#f5f5f7` | `#26262b` | Purpose cards |
| `--consentbar-switch-off` | `#6b6b70` | `#8e8e93` | Switches that are off |
| `--consentbar-focus` | `#1a1a1a` | `#f2f2f2` | Focus ring |
| `--consentbar-radius` | `12px` | `12px` | Corner radius |
| `--consentbar-font` | system fonts | system fonts | Font family |
| `--consentbar-font-size` | `15px` | `15px` | Base font size |
| `--consentbar-z-index` | `2147483000` | `2147483000` | Stacking order |

The defaults meet WCAG AA contrast. If you change colours, check the contrast again. A variable you set applies to both themes. The host element is `#consentbar`.

### Use it with crumbjar

[crumbjar](https://www.npmjs.com/package/crumbjar) can refuse to write cookies whose purpose has no consent. Connect the two with `consentChecker()`:

```js
import { createConsentBar, consentChecker } from 'consentbar'
import { setConsentChecker, setCookie } from 'crumbjar'

const bar = createConsentBar(config)
setConsentChecker(consentChecker(bar))

setCookie('_ga', 'GA1.1.123', { purpose: 'analytics' })   // => false until the user agrees
```

`consentChecker(bar)` returns `(purpose) => boolean`. Any library that takes a function like that works the same way.

## API

### createConsentBar(config)

```ts
function createConsentBar(config: ConsentBarConfig): ConsentBarController
```

Creates the banner and panel, adds them to the page and returns a controller. Throws a `TypeError` for an invalid config, and an `Error` when called on the server. `consentbar/core` exports the same function with only English built in.

| Option | Type | Default | Description |
|---|---|---|---|
| `purposes` | `Purpose[]` | required | The purposes you ask consent for. See [Purpose](#purpose). |
| `notice` | `NoticeDetails` | required | Your notice details. See [NoticeDetails](#noticedetails). |
| `version` | `string \| number` | `'1'` | Version of your notice. When it changes, users are asked again. |
| `expiresAfterDays` | `number` | `365` | Days until a choice expires and users are asked again. Also the cookie lifetime. |
| `language` | `string` | browser language, then `'en'` | The first interface language. A language the user picked earlier wins. |
| `languages` | `(string \| ConsentBarLanguage \| ConsentBarLanguageInput)[]` | all built-in | Languages offered in the switcher. The switcher is hidden when there is only one. |
| `texts` | `Record<string, Partial<ConsentBarTexts>>` | none | Your own texts per language code. |
| `storage` | `'cookie' \| 'localStorage'` | `'cookie'` | Where the choice is kept. The cookie uses `Path=/`, `SameSite=Lax`, and `Secure` on HTTPS. |
| `cookieName` | `string` | `'consentbar'` | Name of the cookie or localStorage key. Records are kept in localStorage under `<cookieName>_records`. |
| `cookieDomain` | `string` | not set | `Domain` of the cookie, to share the choice with subdomains. |
| `position` | `'bottom' \| 'top' \| 'center'` | `'bottom'` | Where the banner appears. |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'auto'` | Colour theme. `'auto'` follows the system setting. |
| `cssVars` | `Record<string, string>` | none | CSS custom properties to set. See [Change the look](#change-the-look). |
| `floatingButton` | `boolean \| 'left' \| 'right'` | `true` (left) | The button that reopens the panel after a choice. `false` hides it. |
| `autoShow` | `boolean` | `true` | Show the banner when there is no valid choice. |
| `gateScripts` | `boolean` | `true` | Activate `data-consent` scripts and iframes. |
| `recordEndpoint` | `string` | not set | URL that receives each record as a JSON `POST`. |
| `recordUserAgent` | `boolean` | `false` | Add the browser user agent to each record. |
| `onConsent` | `(consent, record) => void` | none | Called after every saved choice. |
| `mount` | `HTMLElement` | `document.body` | Element to add the interface to. |

#### Purpose

| Field | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | required | Stable id: letters, digits, `_` and `-`. |
| `title` | `string \| Record<string, string>` | required | Name of the purpose, or one per language code. |
| `description` | `string \| Record<string, string>` | required | What you do with the data and why. |
| `required` | `boolean` | `false` | Always on. Cannot be switched off or withdrawn here. |
| `dataItems` | `string[] \| Record<string, string[]>` | none | The personal data used for this purpose. |

#### NoticeDetails

| Field | Type | Default | Description |
|---|---|---|---|
| `fiduciaryName` | `string` | required | Name of your organisation (the Data Fiduciary). |
| `privacyPolicyUrl` | `string` | required | Link to your privacy policy. |
| `contactEmail` | `string` | required | Grievance officer or DPO email. An `https://` link to a form also works. |
| `boardComplaintUrl` | `string` | not set | Link to the Data Protection Board complaint page. Hidden when not set. |

### Controller

| Method | Returns | Description |
|---|---|---|
| `show()` | `void` | Shows the banner. |
| `hide()` | `void` | Hides the banner and the panel. |
| `openPreferences()` | `void` | Opens the panel. Focus moves into it. |
| `closePreferences()` | `void` | Closes the panel without saving. Focus returns to where it was. |
| `getConsent()` | `ConsentSnapshot` | The current state: `{ decided, purposes, noticeVersion, timestamp, recordId, language }`. |
| `hasConsent(purposeId)` | `boolean` | `true` when the purpose is allowed. Required purposes are always `true`. Unknown ids are `false`. |
| `acceptAll()` | `ConsentRecord` | Allows every purpose and saves. |
| `rejectAll()` | `ConsentRecord` | Refuses every purpose that is not required and saves. |
| `update(choices)` | `ConsentRecord` | Changes some purposes and saves: `update({ analytics: true })`. Unknown ids throw a `TypeError`. Values for required purposes are ignored. |
| `withdraw(purposeId?)` | `ConsentRecord` | Withdraws one purpose, or every purpose that is not required. |
| `reset()` | `void` | Forgets the saved choice and shows the banner. Records are kept. |
| `setLanguage(code)` | `void` | Changes the language. Throws a `TypeError` for a language that is not offered. |
| `getLanguage()` | `string` | The current language code. |
| `on(event, listener)` | `() => void` | Listens to an event. Returns a function that removes the listener. |
| `getRecords()` | `ConsentRecord[]` | Records kept in this browser, oldest first, at most 50. |
| `exportRecords()` | `string` | The same records as a JSON string. |
| `destroy()` | `void` | Removes the interface and the listeners. The saved choice stays. |

The action in a record depends on what happened:

| Call | Action |
|---|---|
| `acceptAll()` | `'given'` |
| `rejectAll()` | `'rejected'`, or `'withdrawn'` when something was allowed before |
| `update()` or "Save choices" as the first choice | `'given'` when something is allowed, otherwise `'rejected'` |
| `update()` or "Save choices" later | `'withdrawn'` when it only turns purposes off, otherwise `'updated'` |
| `withdraw()` | `'withdrawn'` |

### Events

| Event | Payload | When |
|---|---|---|
| `consent` | `{ consent, record }` | After every saved choice. |
| `change` | `{ consent, changed }` | When the state changes. `changed` lists the purpose ids whose value changed. Also fires as the DOM event `consentbar:change` on `document`, with the payload in `event.detail`. |
| `withdraw` | `{ consent, purposes, record }` | When consent is withdrawn for the purposes in `purposes`. |
| `show` | `{ view }` | When the banner (`'banner'`) or panel (`'preferences'`) is shown. |
| `hide` | `{ view }` | When the banner or panel is hidden. |
| `language` | `{ language, dir }` | When the language changes. |

### consentChecker(controller)

```ts
function consentChecker(controller: ConsentBarController): (purpose: string) => boolean
```

Returns a function that calls `controller.hasConsent()`. See [Use it with crumbjar](#use-it-with-crumbjar).

### Languages and texts

Each language is exported by its code from `consentbar`, from `consentbar/languages`, and from its own module `consentbar/languages/<code>`. `allLanguages` lists all 23.

```ts
interface ConsentBarLanguage {
  code: string            // 'hi'
  name: string            // 'हिन्दी'
  englishName: string     // 'Hindi'
  dir: 'ltr' | 'rtl'
  texts: ConsentBarTexts
}
```

`ConsentBarTexts` has these keys (`TEXT_KEYS` lists them): `bannerTitle`, `bannerText`, `acceptAll`, `rejectAll`, `choose`, `preferencesTitle`, `preferencesText`, `save`, `close`, `alwaysOn`, `dataUsed`, `noticeTitle`, `fiduciary`, `privacyPolicy`, `withdrawHelp`, `grievance`, `board`, `language`, `privacyChoices`.

### Types

All types are exported: `ConsentBarConfig`, `ConsentBarController`, `ConsentBarEvent`, `ConsentBarEventMap`, `ConsentSnapshot`, `ConsentRecord`, `ConsentAction`, `Purpose`, `NoticeDetails`, `LocalizedText`, `LocalizedList`, `ConsentBarLanguage`, `ConsentBarLanguageInput`, `ConsentBarTexts`, `TextKey`.

## DPDP checklist

This table shows how consentbar can help with some consent requirements of the DPDP Act, 2023 and the DPDP Rules, 2025. It is a starting point, not legal advice. Check your own duties with a lawyer.

| What the Act and Rules ask | How consentbar helps |
|---|---|
| A notice that describes the personal data and the purpose (Section 5, Rule 3) | Each purpose shows a title, a description and `dataItems`. |
| The notice says how to withdraw consent, how to raise a grievance and how to complain to the Board (Section 5(1), Rule 3) | The panel shows a withdrawal text, your grievance contact and the Board link from `notice`. |
| The notice and consent request can be read in English or a language of the Eighth Schedule (Sections 5(3) and 6(3)) | English and all 22 Eighth Schedule languages are built in, with a language switcher. |
| Consent is specific, informed and given by a clear affirmative action (Section 6(1)) | One switch per purpose, all off by default. Nothing is allowed until the user acts. |
| Contact details of the Data Protection Officer or another person who answers questions (Section 6(3)) | `notice.contactEmail` is shown in the panel. |
| Withdrawal is as easy as giving consent (Section 6(4), Rule 3) | "Reject all" has the same size and style as "Accept all". The floating button opens the panel in one click. `withdraw()` for your own pages. |
| Stop processing after withdrawal (Section 6(6)) | The `withdraw` and `change` events, and the `consentbar:change` DOM event, tell your code when to stop. |
| Be able to prove that notice was given and consent was given (Section 6(10)) | A record for every choice, with notice version, language and time. `recordEndpoint` sends it to your server. |

What consentbar does **not** do:

- It does not make you compliant, and it does not decide which purposes need consent and which are legitimate uses.
- It does not store records for you unless you set `recordEndpoint` and save them on your server. Records in the browser can be deleted by the user.
- It does not handle verifiable consent from a parent for children, or from a lawful guardian for a person with disability (Section 9 and the related Rule).
- It is not a Consent Manager registered with the Data Protection Board under the Rules.
- It does not stop scripts that already ran, delete cookies that were already set, or handle other rights such as access, correction and erasure.
- Its translations are not legally reviewed. See [Notes and limitations](#notes-and-limitations).

## Comparison

| | vanilla-cookieconsent | react-cookie-consent | **consentbar** |
|---|---|---|---|
| Works without React | Yes | No | Yes |
| Zero runtime dependencies | Yes | No | Yes |
| Choice per category or purpose | Yes | No | Yes |
| Preferences panel | Yes | No | Yes |
| Reject button | Yes | Yes | Yes |
| Blocks scripts until consent | Yes | No | Yes |
| Asks again when the notice changes | Yes | No | Yes |
| Right-to-left layout | Yes | No | Yes |
| localStorage instead of a cookie | Yes | No | Yes |
| Script-tag build, no bundler needed | Yes | No | Yes |
| TypeScript types | Yes | Yes | Yes |
| Built-in texts in Indian languages | No | No | Yes |
| DPDP notice fields (grievance contact, Board link) | No | No | Yes |
| Built-in button to reopen preferences | No | No | Yes |
| Sends consent records to your server | No | No | Yes |
| Shadow DOM style isolation | No | No | Yes |

Checked against vanilla-cookieconsent 3.3.0 and react-cookie-consent 10.0.2. vanilla-cookieconsent supports your own translations and can be told which languages are right to left. Both can send records to a server from your own callback code.

## Migrating from vanilla-cookieconsent

Before:

```js
import * as CookieConsent from 'vanilla-cookieconsent'
import 'vanilla-cookieconsent/dist/cookieconsent.css'

CookieConsent.run({
  revision: 2,
  categories: {
    necessary: { enabled: true, readOnly: true },
    analytics: {},
  },
  language: {
    default: 'en',
    translations: {
      en: {
        consentModal: { title: 'We use cookies', description: '...', acceptAllBtn: 'Accept all', acceptNecessaryBtn: 'Reject all', showPreferencesBtn: 'Manage' },
        preferencesModal: { title: 'Preferences', acceptAllBtn: 'Accept all', acceptNecessaryBtn: 'Reject all', savePreferencesBtn: 'Save', sections: [ /* ... */ ] },
      },
    },
  },
  onChange: ({ changedCategories }) => console.log(changedCategories),
})

CookieConsent.acceptedCategory('analytics')
CookieConsent.showPreferences()
```

After:

```js
import { createConsentBar } from 'consentbar'

const bar = createConsentBar({
  version: 2,
  purposes: [
    { id: 'necessary', title: 'Necessary', description: 'Needed for the site to work.', required: true },
    { id: 'analytics', title: 'Analytics', description: 'Counts visits.' },
  ],
  notice: { fiduciaryName: 'Example Pvt Ltd', privacyPolicyUrl: '/privacy', contactEmail: 'grievance@example.in' },
  texts: { en: { bannerTitle: 'We use cookies', choose: 'Manage' } },
})
bar.on('change', ({ changed }) => console.log(changed))

bar.hasConsent('analytics')
bar.openPreferences()
```

| vanilla-cookieconsent | consentbar |
|---|---|
| `run(config)` | `createConsentBar(config)` |
| `categories` | `purposes` (an array, with `title` and `description` on each) |
| `readOnly: true` | `required: true` |
| `revision` | `version` |
| `language.translations` | Built in. Change texts with `texts`, choose languages with `languages`. |
| `cookie.expiresAfterDays` | `expiresAfterDays` |
| `cookie.useLocalStorage: true` | `storage: 'localStorage'` |
| `cookie.name` | `cookieName` |
| `acceptedCategory(name)` | `hasConsent(id)` |
| `acceptCategory('all')` | `acceptAll()` |
| `acceptCategory([])` | `rejectAll()` |
| `showPreferences()` | `openPreferences()` |
| `onConsent`, `onChange` | `on('consent')`, `on('change')` |
| `<script type="text/plain" data-category="analytics">` | `<script type="text/plain" data-consent="analytics">` |
| `data-cc="show-preferencesModal"` | `onclick="bar.openPreferences()"` |

consentbar uses its own cookie, so users see the banner once more after you switch. You no longer need the CSS import.

## Notes and limitations

- **Translations need review by native speakers.** The texts for the 22 languages were written with care, but no native speaker has reviewed them yet. The texts for Bodo, Dogri, Kashmiri, Konkani, Maithili, Manipuri, Santali and Sanskrit are the least certain. Have each language you use reviewed before production, and fix any text with `texts`. Corrections are welcome as issues or pull requests.
- **Scripts used.** Manipuri uses the Bengali script, Santali uses Ol Chiki, and Kashmiri and Sindhi use the Perso-Arabic script. If your users expect another script (for example Meetei Mayek for Manipuri, or Devanagari for Sindhi), pass your own texts. Some devices have no font for Ol Chiki or for Nastaliq, and show a fallback font.
- **Your purpose texts are your job.** Titles, descriptions and data items come from your config. Translate them with per-language objects.
- **Not legal advice.** consentbar helps you meet DPDP consent requirements. It does not make your site compliant by itself.
- **Records in the browser are not proof.** Users can delete them. Use `recordEndpoint` and keep records on your server.
- **Scripts that already ran keep running** after consent is withdrawn. Reload the page or use the script's own opt-out.
- **Scripts added later.** consentbar checks `data-consent` elements on start, when the page finishes loading, and on every change. Elements you add after that are activated at the next change.
- **One bar per page.** Creating two works, but users would see two banners.
- **Server-side rendering.** Importing is safe on the server. `createConsentBar()` throws there.
- **Browser support.** Current versions of Chrome, Edge, Firefox and Safari. It uses Shadow DOM, CSS grid and `:focus-visible`. Without Shadow DOM, it falls back to prefixed `cb-` classes, and your site CSS can then affect it.

## Requirements

- A browser for the interface. Node.js 20 or newer for importing on the server and for tooling.
- ESM, CommonJS, and a script-tag build (`dist/consentbar.global.js`).
- TypeScript types included.
- Zero dependencies.

## License

MIT
