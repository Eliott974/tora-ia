// Endurance : plus d'un an d'utilisation avec les vraies règles et le vrai contenu.
import { describe, expect, it } from 'vitest';
import { BADGES } from '../src/lib/badges';
import { buildExport, parseExport, sanitizeSave } from '../src/lib/save';
import { nextLevel } from '../src/lib/progress';
import { LEVELS, WORLDS, simulate } from './parcours-sim';

describe("plus d'un an d'utilisation", () => {
  const assidu = simulate({ days: 400, seed: 'assidu', skill: 0.9 });
  const irregulier = simulate({ days: 400, seed: 'irregulier', skill: 0.7, absent: (d) => d % 5 === 4 || (d > 60 && d < 75) });
  const expert = simulate({ days: 150, seed: 'expert', skill: 0.98, secondsPerQuestion: 40 });

  it("le parcours se termine : 110 niveaux, sans jamais se bloquer", () => {
    for (const r of [assidu, irregulier, expert]) {
      expect(r.finishedOnDay).not.toBeNull();
      expect(Object.values(r.save.levels).filter((l) => l.completed)).toHaveLength(110);
      expect(nextLevel(r.save, WORLDS, new Set(LEVELS.keys()))).toBeNull();
    }
  });

  it('série, gels et coffres restent cohérents', () => {
    expect(assidu.save.player.streak).toMatchObject({ current: 400, best: 400 });
    expect(irregulier.save.player.streak.current).toBeLessThan(400);
    for (const { save } of [assidu, irregulier, expert]) {
      expect(save.player.freezes).toBeGreaterThanOrEqual(0);
      expect(save.player.freezes).toBeLessThanOrEqual(2);
      expect(save.chests).toBe(0);
      expect(new Set(save.cosmetics.owned).size).toBe(save.cosmetics.owned.length);
    }
  });

  it('à 90 % de réussite, les révisions ne débordent pas : au pire deux séances de 15 à rattraper', () => {
    expect(assidu.maxDue).toBeLessThanOrEqual(30);
  });

  it('la sauvegarde reste intacte après nettoyage, export et import, et reste petite', () => {
    for (const { save } of [assidu, irregulier, expert]) {
      expect(sanitizeSave(save)).toEqual(save);
      const file = buildExport(save);
      expect(parseExport(file)).toEqual(save);
      expect(file.length).toBeLessThan(500_000);
    }
  });

  it('chaque badge peut être gagné (« Prudent » dépend de l\'export)', () => {
    const got = new Set([...Object.keys(assidu.save.badges), ...Object.keys(irregulier.save.badges), ...Object.keys(expert.save.badges)]);
    expect(BADGES.map((b) => b.id).filter((id) => !got.has(id))).toEqual(['prudent']);
  });
});
