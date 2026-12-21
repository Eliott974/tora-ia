import { describe, it, expect } from 'vitest';
import { updateStat, isDue, dueIds, INTERVALS, MASTERED } from '../src/lib/leitner';

describe('révision espacée (Leitner)', () => {
  it('une erreur envoie la question en boîte 1, à revoir demain', () => {
    const s = updateStat(undefined, false, '2026-03-10');
    expect(s).toEqual({ seen: 1, correct: 0, wrong: 1, box: 1, dueDay: '2026-03-11' });
  });

  it('une bonne réponse sans erreur préalable ne crée pas de révision', () => {
    expect(updateStat(undefined, true, '2026-03-10')).toEqual({ seen: 1, correct: 1, wrong: 0, box: 0, dueDay: null });
  });

  it('réussir une question due la fait monter de boîte avec des intervalles croissants', () => {
    let s = updateStat(undefined, false, '2026-03-10'); // boîte 1, due le 11
    let day = '2026-03-11';
    const seen: [number, string | null][] = [];
    for (let i = 0; i < 5; i++) {
      s = updateStat(s, true, day);
      seen.push([s.box, s.dueDay]);
      if (s.dueDay) day = s.dueDay;
    }
    expect(seen).toEqual([
      [2, '2026-03-14'], // +3
      [3, '2026-03-21'], // +7
      [4, '2026-04-06'], // +16
      [5, '2026-05-11'], // +35
      [MASTERED, null],
    ]);
    expect(INTERVALS).toEqual({ 1: 1, 2: 3, 3: 7, 4: 16, 5: 35 });
  });

  it("réussir une question pas encore due ne change pas sa boîte", () => {
    const s = updateStat(undefined, false, '2026-03-10');
    const t = updateStat(s, true, '2026-03-10');
    expect(t.box).toBe(1);
    expect(t.dueDay).toBe('2026-03-11');
  });

  it('rater une question en boîte 4 la renvoie en boîte 1', () => {
    const s = { seen: 5, correct: 4, wrong: 1, box: 4, dueDay: '2026-03-10' };
    expect(updateStat(s, false, '2026-03-10')).toMatchObject({ box: 1, dueDay: '2026-03-11' });
  });

  it('une question en retard reste due', () => {
    expect(isDue({ seen: 1, correct: 0, wrong: 1, box: 1, dueDay: '2026-03-01' }, '2026-03-20')).toBe(true);
    expect(isDue({ seen: 1, correct: 1, wrong: 0, box: MASTERED, dueDay: null }, '2026-03-20')).toBe(false);
  });

  it('liste des révisions du jour, les plus anciennes en premier', () => {
    const answers = {
      'm01-n01-e02': { seen: 1, correct: 0, wrong: 1, box: 1, dueDay: '2026-03-12' },
      'm01-n01-e01': { seen: 1, correct: 0, wrong: 1, box: 2, dueDay: '2026-03-09' },
      'm01-n01-e03': { seen: 1, correct: 0, wrong: 1, box: 1, dueDay: '2026-03-30' },
      'm01-n01-e04': { seen: 1, correct: 1, wrong: 0, box: 0, dueDay: null },
    };
    expect(dueIds(answers, '2026-03-12')).toEqual(['m01-n01-e01', 'm01-n01-e02']);
  });
});
