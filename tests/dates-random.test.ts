import { describe, it, expect } from 'vitest';
import { addDays, diffDays, localDay } from '../src/lib/dates';
import { shuffle, seededRng, shuffleNotIdentity } from '../src/lib/random';

describe('dates en jours locaux', () => {
  it('ajoute des jours en traversant mois, années et changement d\'heure', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30'); // passage à l'heure d'été en Europe
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26'); // passage à l'heure d'hiver
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29'); // année bissextile
  });
  it('différence en jours', () => {
    expect(diffDays('2026-03-01', '2026-03-31')).toBe(30);
    expect(diffDays('2026-03-31', '2026-03-01')).toBe(-30);
    expect(diffDays('2026-03-28', '2026-03-30')).toBe(2);
  });
  it('jour local au format AAAA-MM-JJ', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('mélange', () => {
  it('conserve tous les éléments', () => {
    const a = [1, 2, 3, 4, 5, 6];
    expect(shuffle(a).sort()).toEqual(a);
    expect(a).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it('est reproductible avec une graine', () => {
    expect(shuffle([1, 2, 3, 4, 5], seededRng('x'))).toEqual(shuffle([1, 2, 3, 4, 5], seededRng('x')));
  });
  it("produit tous les ordres possibles (pas de biais grossier)", () => {
    const rng = seededRng('biais');
    const counts = new Map<string, number>();
    for (let i = 0; i < 6000; i++) {
      const k = shuffle(['a', 'b', 'c'], rng).join('');
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    expect(counts.size).toBe(6);
    for (const n of counts.values()) expect(n).toBeGreaterThan(800);
  });
  it("le mélange « pas identique » ne renvoie jamais l'ordre d'origine", () => {
    const rng = seededRng('id');
    for (let i = 0; i < 200; i++) expect(shuffleNotIdentity([1, 2, 3], rng)).not.toEqual([1, 2, 3]);
  });
});
