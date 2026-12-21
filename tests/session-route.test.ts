import { describe, it, expect } from 'vitest';
import { finishSession, type SessionInput } from '../src/lib/session';
import { defaultSave } from '../src/lib/save';
import { newTally, tallyAnswer, XP } from '../src/lib/xp';
import { parseHash } from '../src/lib/route';
import type { Outcome, Save } from '../src/lib/types';

const tally = (answers: boolean[], mode: any = 'level') => answers.reduce((t, a) => tallyAnswer(t, a, mode), newTally());
const outcomes = (answers: boolean[], level = 'm01-n01'): Outcome[] =>
  answers.map((c, i) => ({ exerciseId: `${level}-e${String(i + 1).padStart(2, '0')}`, correct: c, type: 'qcm' }));
const at = (day: string, hour = 12) => new Date(`${day}T${String(hour).padStart(2, '0')}:00:00`);
const level = (save: Save, answers: boolean[], day: string, extra: Partial<SessionInput> = {}, id = 'm01-n01', boss = false) =>
  finishSession(save, { mode: 'level', level: { id, boss }, tally: tally(answers), outcomes: outcomes(answers, id), seconds: 60, now: at(day), ...extra });

describe('fin de partie', () => {
  it('premier passage : XP complets, niveau terminé, série démarrée', () => {
    const r = level(defaultSave(), [true, true, false], '2026-03-10');
    expect(r.save.levels['m01-n01'].completed).toBe(true);
    expect(r.save.player.xp).toBe(r.xpTotal);
    expect(r.xpLines.find((l) => l.label === 'Niveau terminé')?.xp).toBe(XP.levelDone);
    expect(r.save.player.streak).toEqual({ current: 1, best: 1, lastActiveDay: '2026-03-10' });
    expect(r.streak.extended).toBe(true);
  });

  it('niveau rejoué : moitié des XP, et la série ne compte qu\'une fois par jour', () => {
    const a = [true, true, true];
    const first = level(defaultSave(), a, '2026-03-10');
    const again = level(first.save, a, '2026-03-10');
    expect(again.xpTotal).toBe(Math.floor(first.xpTotal / 2));
    expect(again.save.player.streak.current).toBe(1);
    expect(again.streak.extended).toBe(false);
  });

  it("rejouer ses erreurs ne fausse pas la précision et ne touche pas à l'état du niveau", () => {
    const first = level(defaultSave(), [true, false], '2026-03-10');
    const practice = finishSession(first.save, {
      mode: 'practice', level: { id: 'm01-n01', boss: false }, tally: tally([true], 'practice'),
      outcomes: [{ exerciseId: 'm01-n01-e02', correct: true, type: 'qcm' }], seconds: 10, now: at('2026-03-10'),
    });
    expect(practice.save.answers['m01-n01-e02']).toMatchObject({ seen: 1, wrong: 1, correct: 0 });
    expect(practice.save.levels).toEqual(first.save.levels);
    expect(practice.xpTotal).toBe(XP.practiceCorrect);
  });

  it('objectif quotidien : un seul coffre par jour, quand le temps cumulé l\'atteint', () => {
    let s = defaultSave(); // objectif 10 min
    let r = level(s, [true], '2026-03-10', { seconds: 400 });
    expect(r.goalReachedNow).toBe(false);
    r = level(r.save, [true], '2026-03-10', { seconds: 300 });
    expect(r.goalReachedNow).toBe(true);
    expect(r.save.chests).toBe(1);
    r = level(r.save, [true], '2026-03-10', { seconds: 900 });
    expect(r.goalReachedNow).toBe(false);
    expect(r.save.chests).toBe(1);
    expect(r.save.stats.goalMetDays).toEqual(['2026-03-10']);
    s = r.save;
    expect(s.player.activeSecondsByDay['2026-03-10']).toBe(1600);
  });

  it('le temps compté par partie est plafonné', () => {
    const r = level(defaultSave(), [true], '2026-03-10', { seconds: 99_999 });
    expect(r.save.player.activeSecondsByDay['2026-03-10']).toBe(3600);
  });

  it('boss réussi pour la première fois : coffre, et badge « persévérant » après un échec', () => {
    const fail = level(defaultSave(), [...Array(10).fill(true), ...Array(5).fill(false)], '2026-03-10', {}, 'm01-n11', true);
    expect(fail.bossFailed).toBe(true);
    expect(fail.save.chests).toBe(0);
    const win = level(fail.save, Array(15).fill(true), '2026-03-11', {}, 'm01-n11', true);
    expect(win.bossFailed).toBe(false);
    expect(win.save.chests).toBe(1);
    expect(win.badges.map((b) => b.id)).toEqual(expect.arrayContaining(['boss-perseverant', 'boss-parfait', 'monde-1']));
  });

  it('niveau parfait en moins de 3 minutes : badge éclair', () => {
    const r = level(defaultSave(), Array(11).fill(true), '2026-03-10', { seconds: 150 });
    expect(r.badges.map((b) => b.id)).toEqual(expect.arrayContaining(['eclair', 'parfait-1', 'premier-pas', 'combo-5', 'combo-10']));
  });

  it('lève-tôt et oiseau de nuit', () => {
    const early = finishSession(defaultSave(), { mode: 'level', level: { id: 'm01-n01', boss: false }, tally: tally([true]), outcomes: outcomes([true]), seconds: 30, now: at('2026-03-10', 6) });
    expect(early.save.stats.earlyBird).toBe(true);
    expect(early.save.stats.earlyBird).toBe(true);
    const night = finishSession(defaultSave(), { mode: 'level', level: { id: 'm01-n01', boss: false }, tally: tally([true]), outcomes: outcomes([true]), seconds: 30, now: at('2026-03-10', 23) });
    expect(night.save.stats.nightOwl).toBe(true);
  });

  it('révisions : 5 XP par bonne réponse, la question monte de boîte', () => {
    const first = level(defaultSave(), [false], '2026-03-10');
    const r = finishSession(first.save, {
      mode: 'review', tally: tally([true], 'review'), outcomes: [{ exerciseId: 'm01-n01-e01', correct: true, type: 'qcm' }], seconds: 20, now: at('2026-03-11'),
    });
    expect(r.xpTotal).toBe(XP.reviewCorrect);
    expect(r.save.answers['m01-n01-e01']).toMatchObject({ box: 2, dueDay: '2026-03-14' });
    expect(r.save.stats.reviewsCorrect).toBe(1);
    expect(r.save.player.streak.current).toBe(2);
  });

  it('défi du jour : seule la première tentative compte (score, XP, badge)', () => {
    const o = outcomes([true, true, true, true, true], 'm01-n02');
    const first = finishSession(defaultSave(), { mode: 'challenge', tally: tally([true, true, true, false, false]), outcomes: o, seconds: 60, now: at('2026-03-10') });
    expect(first.xpLines.some((l) => l.xp === XP.challengeDone)).toBe(true);
    expect(first.save.stats.dailyChallenges['2026-03-10']).toBe(3);
    const again = finishSession(first.save, { mode: 'challenge', tally: tally([true, true, true, true, true]), outcomes: o, seconds: 60, now: at('2026-03-10') });
    expect(again.xpTotal).toBe(0);
    expect(again.save.player.xp).toBe(first.save.player.xp);
    expect(again.save.stats.dailyChallenges['2026-03-10']).toBe(3);
    expect(again.badges.map((b) => b.id)).not.toContain('defi-parfait');
    expect(again.save.stats.bestCombo).toBe(first.save.stats.bestCombo);
  });

  it('une partie commencée avant minuit compte pour la veille', () => {
    const r = finishSession(defaultSave(), {
      mode: 'challenge', tally: tally([true]), outcomes: outcomes([true]), seconds: 120,
      now: new Date('2026-03-11T00:02:00'), startedAt: new Date('2026-03-10T23:58:00'),
    });
    expect(r.save.stats.dailyChallenges).toEqual({ '2026-03-10': 1 });
    expect(r.save.player.activeSecondsByDay).toEqual({ '2026-03-10': 120 });
    expect(r.save.player.streak.lastActiveDay).toBe('2026-03-10');
  });

  it("« lève-tôt » seulement entre 5 h et 7 h (pas à 1 h du matin)", () => {
    const r = finishSession(defaultSave(), { mode: 'level', level: { id: 'm01-n01', boss: false }, tally: tally([true]), outcomes: outcomes([true]), seconds: 30, now: at('2026-03-10', 1) });
    expect(r.save.stats.earlyBird).toBe(false);
  });

  it('les types réussis sont comptés (badge polyvalent)', () => {
    const types = ['qcm', 'vrai-faux', 'ordre', 'relier', 'trous', 'erreur', 'comparaison', 'cas', 'diagnostic', 'estimation'] as const;
    const o: Outcome[] = types.map((t, i) => ({ exerciseId: `m01-n01-e${String(i + 1).padStart(2, '0')}`, correct: true, type: t }));
    const r = finishSession(defaultSave(), { mode: 'level', level: { id: 'm01-n01', boss: false }, tally: tally(Array(10).fill(true)), outcomes: o, seconds: 600, now: at('2026-03-10') });
    expect(r.badges.map((b) => b.id)).toContain('polyvalent');
  });
});

describe('navigation', () => {
  it('reconnaît les écrans et ignore le reste', () => {
    expect(parseHash('#/niveau/m01-n03')).toEqual({ name: 'level', id: 'm01-n03' });
    expect(parseHash('#/profil')).toEqual({ name: 'profile' });
    expect(parseHash('#/reglages')).toEqual({ name: 'settings' });
    expect(parseHash('#/revisions')).toEqual({ name: 'review' });
    expect(parseHash('#/defi')).toEqual({ name: 'challenge' });
    expect(parseHash('#/badges')).toEqual({ name: 'badges' });
    expect(parseHash('#/garde-robe')).toEqual({ name: 'wardrobe' });
    expect(parseHash('')).toEqual({ name: 'map' });
    expect(parseHash('#/niveau/<script>')).toEqual({ name: 'map' });
    expect(parseHash('#/niveau/m01-n03/autre')).toEqual({ name: 'map' });
  });
});
