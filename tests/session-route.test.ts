import { describe, it, expect } from 'vitest';
import { finishSession } from '../src/lib/session';
import { defaultSave } from '../src/lib/save';
import { newTally, tallyAnswer, XP } from '../src/lib/xp';
import { parseHash } from '../src/lib/route';

const tally = (answers: boolean[], practice = false) => answers.reduce((t, a) => tallyAnswer(t, a, practice), newTally());
const outcomes = (answers: boolean[]) => answers.map((c, i) => ({ exerciseId: `m01-n01-e${String(i + 1).padStart(2, '0')}`, correct: c }));

describe('fin de partie', () => {
  it('premier passage : XP complets, niveau terminé', () => {
    const a = [true, true, false];
    const r = finishSession(defaultSave(), { id: 'm01-n01', boss: false }, tally(a), outcomes(a), false, '2026-03-10');
    expect(r.save.levels['m01-n01'].completed).toBe(true);
    expect(r.save.player.xp).toBe(r.xp.total);
    expect(r.xp.completion).toBe(XP.levelDone);
  });

  it('niveau rejoué : moitié des XP', () => {
    const a = [true, true, true];
    const first = finishSession(defaultSave(), { id: 'm01-n01', boss: false }, tally(a), outcomes(a), false, '2026-03-10');
    const again = finishSession(first.save, { id: 'm01-n01', boss: false }, tally(a), outcomes(a), false, '2026-03-11');
    expect(again.xp.total).toBe(Math.floor(first.xp.total / 2));
  });

  it("rejouer ses erreurs ne fausse pas la précision et ne touche pas à l'état du niveau", () => {
    const a = [true, false];
    const first = finishSession(defaultSave(), { id: 'm01-n01', boss: false }, tally(a), outcomes(a), false, '2026-03-10');
    const practice = finishSession(first.save, { id: 'm01-n01', boss: false }, tally([true], true), [{ exerciseId: 'm01-n01-e02', correct: true }], true, '2026-03-10');
    expect(practice.save.answers['m01-n01-e02']).toMatchObject({ seen: 1, wrong: 1, correct: 0 });
    expect(practice.save.levels).toEqual(first.save.levels);
    expect(practice.xp.total).toBe(XP.practiceCorrect);
  });
});

describe('navigation', () => {
  it('reconnaît les écrans et ignore le reste', () => {
    expect(parseHash('#/niveau/m01-n03')).toEqual({ name: 'level', id: 'm01-n03' });
    expect(parseHash('#/profil')).toEqual({ name: 'profile' });
    expect(parseHash('#/reglages')).toEqual({ name: 'settings' });
    expect(parseHash('')).toEqual({ name: 'map' });
    expect(parseHash('#/niveau/<script>')).toEqual({ name: 'map' });
    expect(parseHash('#/niveau/m01-n03/autre')).toEqual({ name: 'map' });
  });
});
