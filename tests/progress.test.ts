import { describe, it, expect } from 'vitest';
import { defaultSave } from '../src/lib/save';
import { applyLevelResult, applyPracticeResult, isWorldUnlocked, levelState, nextLevel, levelId } from '../src/lib/progress';
import type { WorldMeta } from '../src/lib/types';

const worlds: WorldMeta[] = [1, 2, 3].map((n) => ({ number: n, title: `M${n}`, subtitle: '', color: '#000000', levels: Array.from({ length: 11 }, (_, i) => `N${i + 1}`) }));
const result = (id: string, correct: number, total: number, boss = false) => ({
  levelId: id, boss, correct, total, xp: 10, day: '2026-03-10',
  answers: Array.from({ length: total }, (_, i) => ({ exerciseId: `${id}-e${String(i + 1).padStart(2, '0')}`, correct: i < correct })),
});

describe('progression et déblocages', () => {
  it('au départ, seul le niveau 1 du monde 1 est disponible', () => {
    const s = defaultSave();
    expect(levelState(s, worlds, 1, 1)).toBe('available');
    expect(levelState(s, worlds, 1, 2)).toBe('locked');
    expect(levelState(s, worlds, 2, 1)).toBe('locked');
  });

  it('terminer un niveau ouvre le suivant, même avec des erreurs (pas de seuil)', () => {
    const s = applyLevelResult(defaultSave(), result('m01-n01', 2, 11));
    expect(levelState(s, worlds, 1, 1)).toBe('completed');
    expect(levelState(s, worlds, 1, 2)).toBe('available');
  });

  it('un niveau sans faute est marqué parfait', () => {
    const s = applyLevelResult(defaultSave(), result('m01-n01', 11, 11));
    expect(levelState(s, worlds, 1, 1)).toBe('perfect');
  });

  it('le monde suivant ne s\'ouvre qu\'avec un boss réussi à 80 % ou plus', () => {
    let s = defaultSave();
    s = applyLevelResult(s, result('m01-n11', 11, 15, true)); // 73 %
    expect(s.levels['m01-n11'].completed).toBe(false);
    expect(isWorldUnlocked(s, worlds, 2)).toBe(false);
    s = applyLevelResult(s, result('m01-n11', 12, 15, true)); // 80 %
    expect(s.levels['m01-n11'].completed).toBe(true);
    expect(isWorldUnlocked(s, worlds, 2)).toBe(true);
    expect(levelState(s, worlds, 2, 1)).toBe('available');
  });

  it('rejouer moins bien ne fait pas perdre le meilleur score ni l\'état terminé', () => {
    let s = applyLevelResult(defaultSave(), result('m01-n01', 10, 11));
    s = applyLevelResult(s, result('m01-n01', 1, 11));
    expect(s.levels['m01-n01']).toMatchObject({ completed: true, bestScore: 10 / 11, attempts: 2 });
  });

  it('enregistre XP et statistiques de réponses', () => {
    const s = applyLevelResult(defaultSave(), result('m01-n01', 9, 11));
    expect(s.player.xp).toBe(10);
    expect(s.answers['m01-n01-e10']).toMatchObject({ wrong: 1, box: 1, dueDay: '2026-03-11' });
    expect(s.answers['m01-n01-e01']).toMatchObject({ correct: 1, box: 0 });
  });

  it("ne modifie pas la sauvegarde d'origine (fonction pure)", () => {
    const s = defaultSave();
    applyLevelResult(s, result('m01-n01', 9, 11));
    expect(s.levels).toEqual({});
    expect(s.player.xp).toBe(0);
  });

  it('rejouer ses erreurs ne change pas l\'état du niveau', () => {
    const s = applyPracticeResult(defaultSave(), [{ exerciseId: 'm01-n01-e01', correct: true }], 5, '2026-03-10');
    expect(s.levels).toEqual({});
    expect(s.player.xp).toBe(5);
  });

  it('prochain niveau : le premier disponible dont le contenu existe', () => {
    const built = new Set([levelId(1, 1), levelId(1, 2)]);
    let s = defaultSave();
    expect(nextLevel(s, worlds, built)).toBe('m01-n01');
    s = applyLevelResult(s, result('m01-n01', 5, 11));
    expect(nextLevel(s, worlds, built)).toBe('m01-n02');
    s = applyLevelResult(s, result('m01-n02', 5, 11));
    expect(nextLevel(s, worlds, built)).toBeNull();
  });
});
