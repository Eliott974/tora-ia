import { describe, it, expect } from 'vitest';
import { comboBonus, newTally, tallyAnswer, levelXp, playerLevel, xpForLevel, titleFor, levelProgress, XP } from '../src/lib/xp';

const run = (answers: boolean[], practice = false) => answers.reduce((t, a) => tallyAnswer(t, a, practice), newTally());

describe('XP et combos', () => {
  it('bonus de combo : rien avant 3, +2 par cran, plafonné à +10', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 20].map(comboBonus)).toEqual([0, 0, 2, 4, 6, 8, 10, 10, 10]);
  });

  it('une erreur remet le combo à zéro mais garde le meilleur combo', () => {
    const t = run([true, true, true, false, true]);
    expect(t.combo).toBe(1);
    expect(t.bestCombo).toBe(3);
    expect(t.correct).toBe(4);
    expect(t.total).toBe(5);
    expect(t.xp).toBe(4 * XP.correct + 2);
  });

  it('niveau parfait de 11 questions', () => {
    const t = run(Array(11).fill(true));
    const x = levelXp(t, { boss: false, alreadyCompleted: false });
    const combo = [3, 4, 5, 6, 7, 8, 9, 10, 11].map(comboBonus).reduce((a, b) => a + b, 0);
    expect(x.answers).toBe(110 + combo);
    expect(x.completion).toBe(XP.levelDone);
    expect(x.perfect).toBe(XP.perfect);
    expect(x.total).toBe(110 + combo + XP.levelDone + XP.perfect);
  });

  it('rejouer un niveau terminé rapporte la moitié (arrondi en dessous)', () => {
    const t = run([true, false, true]);
    const first = levelXp(t, { boss: false, alreadyCompleted: false });
    const replay = levelXp(t, { boss: false, alreadyCompleted: true });
    expect(replay.total).toBe(Math.floor(first.total / 2));
    expect(replay.replayHalved).toBe(true);
  });

  it('boss : pas de bonus de réussite sous 80 %', () => {
    const fail = run([...Array(7).fill(true), ...Array(3).fill(false)]); // 70 %
    expect(levelXp(fail, { boss: true, alreadyCompleted: false })).toMatchObject({ completion: 0, boss: 0 });
    const ok = run([...Array(8).fill(true), ...Array(2).fill(false)]); // 80 %
    expect(levelXp(ok, { boss: true, alreadyCompleted: false })).toMatchObject({ completion: XP.levelDone, boss: XP.bossPassed });
  });

  it('rejouer ses erreurs : 5 XP par bonne réponse, sans combo', () => {
    expect(run([true, true, true, true], true).xp).toBe(4 * XP.practiceCorrect);
  });
});

describe('niveaux de joueur et titres', () => {
  it('seuils', () => {
    expect([1, 2, 3, 4].map(xpForLevel)).toEqual([0, 100, 300, 600]);
    expect(playerLevel(0)).toBe(1);
    expect(playerLevel(99)).toBe(1);
    expect(playerLevel(100)).toBe(2);
    expect(playerLevel(299)).toBe(2);
    expect(playerLevel(300)).toBe(3);
    expect(playerLevel(10_000_000)).toBe(30);
  });
  it('progression dans le niveau', () => {
    expect(levelProgress(150)).toEqual({ level: 2, into: 50, needed: 200 });
  });
  it('titres de Apprenti à Architecte IA', () => {
    expect(titleFor(1)).toBe('Apprenti');
    expect(titleFor(5)).toBe('Bricoleur de prompts');
    expect(titleFor(30)).toBe('Architecte IA');
  });
});
