import { describe, expect, it } from 'vitest';
import { contrast, inkOn, lockedColor } from '../src/lib/color';
import { WORLDS } from '../src/lib/content';

describe('contraste', () => {
  it('valeurs de référence', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrast('#ffffff', '#ffffff')).toBe(1);
  });
  it('le texte des bandeaux est lisible dans les 10 mondes, ouverts ou verrouillés', () => {
    for (const w of WORLDS) for (const c of [w.color, lockedColor(w.color)]) expect(contrast(c, inkOn(c)), w.title).toBeGreaterThanOrEqual(4.5);
  });
});
