import { describe, expect, it } from 'vitest';
import { plural, typo } from '../src/lib/typo';

const N = '\u00a0';

describe('typographie française', () => {
  it('colle les guillemets et la ponctuation double au mot voisin', () => {
    expect(typo('25 % à « lit », vraiment ?')).toBe(`25${N}% à «${N}lit${N}», vraiment${N}?`);
    expect(typo('Attention : non ; oui !')).toBe(`Attention${N}: non${N}; oui${N}!`);
  });
  it('colle les groupes de milliers, sans toucher aux autres nombres', () => {
    expect(typo('1 000 000 tokens')).toBe(`1${N}000${N}000 tokens`);
    expect(typo('en 2026 300 personnes et 12 34')).not.toContain(`12${N}34`);
  });
  it('ne change que des espaces', () => {
    const t = 'Il a dit : « 40 000 » (sûr ?)';
    expect(typo(t).replaceAll(N, ' ')).toBe(t);
  });
  it('pluriel à partir de 2', () => {
    expect([0, 1, 2].map((n) => plural(n, 'jour', 'jours'))).toEqual(['jour', 'jour', 'jours']);
  });
});
