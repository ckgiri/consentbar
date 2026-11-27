// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { TEXT_KEYS, allLanguages } from '../src/index';
import * as core from '../src/core';
import { hi } from '../src/languages/hi';
import { createConsentBar as createCore } from '../src/core';
import { makeConfig, track } from './helpers';

const EIGHTH_SCHEDULE = ['as', 'bn', 'brx', 'doi', 'gu', 'hi', 'kn', 'ks', 'kok', 'mai', 'ml', 'mni', 'mr', 'ne', 'or', 'pa', 'sa', 'sat', 'sd', 'ta', 'te', 'ur'];

describe('built-in languages', () => {
  it('has English and the 22 Eighth Schedule languages', () => {
    expect(allLanguages.map((l) => l.code)).toEqual(['en', ...EIGHTH_SCHEDULE]);
  });

  it.each(allLanguages.map((l) => [l.code, l] as const))('%s has every text, a name and a direction', (_code, lang) => {
    expect(Object.keys(lang.texts).sort()).toEqual([...TEXT_KEYS].sort());
    for (const key of TEXT_KEYS) {
      expect(typeof lang.texts[key]).toBe('string');
      expect(lang.texts[key].trim().length).toBeGreaterThan(0);
    }
    expect(lang.name.trim().length).toBeGreaterThan(0);
    expect(lang.englishName).toMatch(/^[A-Z][a-z]+$/);
    expect(['ltr', 'rtl']).toContain(lang.dir);
  });

  it('marks only Urdu, Kashmiri and Sindhi as right to left', () => {
    expect(allLanguages.filter((l) => l.dir === 'rtl').map((l) => l.code).sort()).toEqual(['ks', 'sd', 'ur']);
  });

  it('translates the buttons (no English left in other languages)', () => {
    const en = allLanguages[0]!;
    for (const lang of allLanguages.slice(1)) {
      for (const key of ['acceptAll', 'rejectAll', 'choose', 'save', 'bannerText'] as const) {
        expect(lang.texts[key], `${lang.code}.${key}`).not.toBe(en.texts[key]);
      }
    }
  });

  it('uses distinct labels for the three banner buttons in every language', () => {
    for (const lang of allLanguages) {
      const labels = [lang.texts.acceptAll, lang.texts.rejectAll, lang.texts.choose];
      expect(new Set(labels).size, lang.code).toBe(3);
    }
  });
});

describe('consentbar/core', () => {
  it('only has English unless you pass languages', () => {
    expect(Object.keys(core)).not.toContain('hi');
    const bar = track(createCore(makeConfig()));
    expect(bar.getLanguage()).toBe('en');
    expect(() => bar.setLanguage('hi')).toThrow(/not offered/);
    bar.destroy();
    expect(() => createCore(makeConfig({ languages: ['hi'] }))).toThrow(/consentbar\/core/);
  });

  it('accepts imported language objects', () => {
    const bar = track(createCore(makeConfig({ languages: ['en', hi], language: 'hi' })));
    expect(bar.getLanguage()).toBe('hi');
  });
});
