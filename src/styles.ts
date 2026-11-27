/** The colours of one theme. Each can be replaced with a CSS custom property. Internal. */
export interface Palette {
  bg: string;
  text: string;
  muted: string;
  border: string;
  divider: string;
  surface: string;
  accent: string;
  accentText: string;
  link: string;
  switchOff: string;
  focus: string;
}

/**
 * Default colours. Text, links and buttons reach WCAG AA (4.5:1). Borders,
 * switches and focus rings reach 3:1. `test/styles.test.ts` checks this.
 */
export const PALETTES: { light: Palette; dark: Palette } = {
  light: {
    bg: '#ffffff',
    text: '#1a1a1a',
    muted: '#474747',
    border: '#767676',
    divider: '#d4d4d8',
    surface: '#f5f5f7',
    accent: '#1d4ed8',
    accentText: '#ffffff',
    link: '#1d4ed8',
    switchOff: '#6b6b70',
    focus: '#1a1a1a',
  },
  dark: {
    bg: '#1c1c1f',
    text: '#f2f2f2',
    muted: '#c8c8cc',
    border: '#8e8e93',
    divider: '#3a3a40',
    surface: '#26262b',
    accent: '#8ab4ff',
    accentText: '#0b1a33',
    link: '#8ab4ff',
    switchOff: '#8e8e93',
    focus: '#f2f2f2',
  },
};

const VAR_NAMES: Record<keyof Palette, string> = {
  bg: 'bg',
  text: 'text',
  muted: 'muted',
  border: 'border',
  divider: 'divider',
  surface: 'surface',
  accent: 'accent',
  accentText: 'accent-text',
  link: 'link',
  switchOff: 'switch-off',
  focus: 'focus',
};

function vars(p: Palette): string {
  return (Object.keys(VAR_NAMES) as (keyof Palette)[])
    .map((k) => `--_${VAR_NAMES[k]}:var(--consentbar-${VAR_NAMES[k]},${p[k]});`)
    .join('');
}

/**
 * The one stylesheet. Every selector starts with `.cb-root`. `.cb-root` resets
 * every inherited property with `all: initial`, because page rules that match
 * the host element (like `* { letter-spacing: 2px }`) win over `:host`.
 * Internal.
 */
export const STYLES = `
:host{all:initial}
.cb-root{all:initial;display:block;${vars(PALETTES.light)}--_radius:var(--consentbar-radius,12px);--_font:var(--consentbar-font,system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Helvetica Neue",Arial,sans-serif);--_z:var(--consentbar-z-index,2147483000);--_shadow:0 8px 32px rgba(0,0,0,.2);font-family:var(--_font);font-size:var(--consentbar-font-size,15px);line-height:1.5;color:var(--_text);text-align:start;-webkit-text-size-adjust:100%}
.cb-root[data-theme=dark]{${vars(PALETTES.dark)}--_shadow:0 8px 32px rgba(0,0,0,.6)}
@media (prefers-color-scheme:dark){.cb-root[data-theme=auto]{${vars(PALETTES.dark)}--_shadow:0 8px 32px rgba(0,0,0,.6)}}
.cb-root[dir=rtl]{line-height:1.8;--_font:var(--consentbar-font,"Noto Naskh Arabic","Noto Nastaliq Urdu","Segoe UI",Tahoma,system-ui,sans-serif)}
.cb-root *,.cb-root *::before,.cb-root *::after{box-sizing:border-box}
.cb-root [hidden]{display:none!important}
.cb-root :focus{outline:none}
.cb-root :focus-visible{outline:3px solid var(--_focus);outline-offset:2px}
.cb-root .cb-dialog:focus-visible{outline:none}
:where(.cb-root) :where(h2,h3,p,ul,dl,dd){margin:0;padding:0}
.cb-root a{color:var(--_link);text-decoration:underline;text-underline-offset:2px}
.cb-root a:hover{text-decoration-thickness:2px}
.cb-banner{position:fixed;z-index:var(--_z);left:16px;right:16px;margin:0 auto;max-width:980px;max-height:calc(100vh - 32px);overflow:auto;background:var(--_bg);color:var(--_text);border:1px solid var(--_border);border-radius:var(--_radius);box-shadow:var(--_shadow);padding:20px}
.cb-banner[data-position=bottom]{bottom:16px}
.cb-banner[data-position=top]{top:16px}
.cb-banner[data-position=center]{top:50%;transform:translateY(-50%);max-width:600px}
.cb-title{font-size:1.15em;font-weight:700;line-height:1.35;margin-bottom:6px}
.cb-text{color:var(--_muted);margin-bottom:14px}
.cb-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.cb-btn{appearance:none;-webkit-appearance:none;margin:0;font:inherit;font-weight:600;line-height:1.3;min-height:44px;padding:10px 14px;border-radius:calc(var(--_radius) * .67);border:2px solid var(--_accent);background:var(--_accent);color:var(--_accent-text);cursor:pointer;text-align:center;width:100%}
.cb-btn:hover{text-decoration:underline;text-underline-offset:3px}
.cb-meta{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;margin-top:14px;font-size:.9em}
.cb-lang{display:inline-flex;align-items:center;gap:8px;color:var(--_muted)}
.cb-select{font:inherit;color:var(--_text);background:var(--_bg);border:1px solid var(--_border);border-radius:8px;padding:6px 8px;min-height:36px;max-width:100%}
.cb-overlay{position:fixed;inset:0;z-index:calc(var(--_z) + 1);background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px}
.cb-dialog{display:flex;flex-direction:column;width:100%;max-width:660px;max-height:calc(100vh - 32px);background:var(--_bg);color:var(--_text);border:1px solid var(--_border);border-radius:var(--_radius);box-shadow:var(--_shadow);overflow:hidden}
.cb-dialog-head{display:flex;align-items:center;gap:12px;padding:14px 16px 14px 20px;border-bottom:1px solid var(--_divider)}
.cb-root[dir=rtl] .cb-dialog-head{padding:14px 20px 14px 16px}
.cb-dialog-title{flex:1;font-size:1.25em;font-weight:700;line-height:1.35}
.cb-close{appearance:none;flex:none;width:44px;height:44px;margin:0;padding:0;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--_text);cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.cb-close:hover{border-color:var(--_border)}
.cb-close svg,.cb-float svg{width:22px;height:22px}
.cb-dialog-body{overflow:auto;padding:16px 20px;display:grid;gap:16px}
.cb-dialog-foot{padding:14px 20px;border-top:1px solid var(--_divider)}
.cb-purposes{list-style:none;display:grid;gap:10px}
.cb-purpose{border:1px solid var(--_divider);border-radius:calc(var(--_radius) * .67);background:var(--_surface);padding:12px 14px}
.cb-purpose-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.cb-purpose-title{font-size:1em;font-weight:700;line-height:1.35}
.cb-toggle{display:inline-flex;align-items:center;gap:8px;flex:none}
.cb-always{font-size:.85em;font-weight:600;color:var(--_muted)}
.cb-switch{appearance:none;position:relative;flex:none;width:52px;height:32px;margin:0;padding:0;border-radius:16px;border:2px solid var(--_switch-off);background:var(--_switch-off);cursor:pointer}
.cb-switch::after{content:"";position:absolute;top:2px;left:2px;width:24px;height:24px;border-radius:50%;background:var(--_bg)}
.cb-switch[aria-checked=true]{background:var(--_accent);border-color:var(--_accent)}
.cb-switch[aria-checked=true]::after{left:22px}
.cb-root[dir=rtl] .cb-switch::after{left:auto;right:2px}
.cb-root[dir=rtl] .cb-switch[aria-checked=true]::after{right:22px}
.cb-switch[aria-disabled=true]{cursor:not-allowed}
.cb-pdesc{margin-top:6px;color:var(--_muted)}
.cb-data{margin-top:6px;font-size:.9em}
.cb-data b{font-weight:600}
.cb-notice{display:grid;gap:8px;border-top:1px solid var(--_divider);padding-top:14px}
.cb-notice h3{font-size:1em;font-weight:700}
.cb-notice dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:4px 12px}
.cb-notice dt{color:var(--_muted)}
.cb-notice dd{overflow-wrap:anywhere}
.cb-links{display:flex;flex-wrap:wrap;gap:6px 18px}
.cb-version{color:var(--_muted);font-size:.85em}
.cb-float{position:fixed;z-index:var(--_z);bottom:16px;left:16px;width:48px;height:48px;margin:0;padding:0;border-radius:50%;border:2px solid var(--_border);background:var(--_bg);color:var(--_link);box-shadow:var(--_shadow);cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.cb-float[data-side=right]{left:auto;right:16px}
@media (max-width:600px){
.cb-actions{grid-template-columns:minmax(0,1fr)}
.cb-banner{left:8px;right:8px;padding:16px}
.cb-banner[data-position=bottom]{bottom:8px}
.cb-banner[data-position=top]{top:8px}
.cb-overlay{padding:0;align-items:flex-end}
.cb-dialog{max-height:100vh;border-radius:var(--_radius) var(--_radius) 0 0}
.cb-notice dl{grid-template-columns:minmax(0,1fr)}
.cb-notice dd{margin-bottom:6px}
}
@media (prefers-reduced-motion:no-preference){
.cb-switch::after{transition:left .15s ease,right .15s ease}
.cb-banner,.cb-dialog{animation:cb-fade .18s ease-out}
}
@keyframes cb-fade{from{opacity:0}to{opacity:1}}
@media (forced-colors:active){.cb-switch[aria-checked=true]::after{background:Highlight}.cb-btn{border-color:ButtonText}}
`;
