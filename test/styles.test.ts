import { describe, expect, it } from 'vitest';
import { PALETTES, STYLES } from '../src/styles';

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

describe.each(Object.entries(PALETTES))('%s theme meets WCAG AA', (_name, p) => {
  it('text, muted text and links reach 4.5:1', () => {
    expect(contrast(p.text, p.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.muted, p.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.muted, p.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.text, p.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.link, p.bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('button text reaches 4.5:1', () => {
    expect(contrast(p.accentText, p.accent)).toBeGreaterThanOrEqual(4.5);
  });

  it('borders, switches and focus rings reach 3:1', () => {
    expect(contrast(p.border, p.bg)).toBeGreaterThanOrEqual(3);
    expect(contrast(p.switchOff, p.bg)).toBeGreaterThanOrEqual(3);
    expect(contrast(p.switchOff, p.surface)).toBeGreaterThanOrEqual(3);
    expect(contrast(p.accent, p.surface)).toBeGreaterThanOrEqual(3);
    expect(contrast(p.focus, p.bg)).toBeGreaterThanOrEqual(3);
    // The switch knob uses the background colour.
    expect(contrast(p.bg, p.accent)).toBeGreaterThanOrEqual(3);
    expect(contrast(p.bg, p.switchOff)).toBeGreaterThanOrEqual(3);
  });
});

describe('stylesheet', () => {
  it('respects reduced motion and has visible focus rings', () => {
    expect(STYLES).toContain('@media (prefers-reduced-motion:no-preference)');
    expect(STYLES).toContain(':focus-visible{outline:3px solid');
  });

  it('loads no external fonts or files', () => {
    expect(STYLES).not.toMatch(/@import|url\(|@font-face/);
  });

  it('stacks the buttons on narrow screens', () => {
    expect(STYLES).toMatch(/@media \(max-width:600px\)\{\s*\.cb-actions\{grid-template-columns:minmax\(0,1fr\)\}/);
  });
});
