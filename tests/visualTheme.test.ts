/// <reference types="node" />
import test from 'node:test';
import assert from 'node:assert/strict';
import { C, tones } from '../src/theme';

// WCAG nominal color contrast; this is not a full accessibility certification.
function luminance(hex: string) {
  const values = hex
    .slice(1)
    .match(/.{2}/g)!
    .map((x) => parseInt(x, 16) / 255);
  const [r, g, b] = values.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const l = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l[0] + 0.05) / (l[1] + 0.05);
}
test('standard text colors meet 4.5:1 on light surfaces', () => {
  for (const fg of [C.ink, C.muted, C.soft, C.green, C.red, C.blue, C.accent, C.brand])
    for (const bg of [C.surface, C.bg]) assert.ok(contrast(fg, bg) >= 4.5, fg + ' on ' + bg);
});
test('status badge text is readable on each semantic background', () => {
  for (const [tone, { fg, bg }] of Object.entries(tones)) assert.ok(contrast(fg, bg) >= 4.5, tone);
});
test('dark panel labels and provisional brand mark have strong contrast', () => {
  for (const fg of [C.onDarkMuted, C.brandOnDark, '#FFFFFF'])
    for (const bg of [C.nav, C.darkSurface]) assert.ok(contrast(fg, bg) >= 4.5, fg + ' on ' + bg);
});

test('corporate red primary buttons and selected navigation remain readable', () => {
  assert.ok(contrast('#FFFFFF', C.brand) >= 4.5);
  assert.ok(contrast(C.brand, C.brandBg) >= 4.5);
  assert.notEqual(C.brandBg, C.accentBg);
});
