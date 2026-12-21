// Révision espacée, méthode des boîtes de Leitner (5 boîtes, puis « maîtrisée »).
import type { AnswerStat } from './types';
import { addDays, diffDays } from './dates';

/** Délai en jours avant la prochaine révision, selon la boîte. */
export const INTERVALS: Record<number, number> = { 1: 1, 2: 3, 3: 7, 4: 16, 5: 35 };
export const MASTERED = 6;

export const emptyStat = (): AnswerStat => ({ seen: 0, correct: 0, wrong: 0, box: 0, dueDay: null });

export function isDue(s: AnswerStat, today: string): boolean {
  return s.box >= 1 && s.box <= 5 && s.dueDay !== null && diffDays(s.dueDay, today) >= 0;
}

/**
 * Met à jour la statistique d'une question.
 * - Raté : retour en boîte 1, à revoir demain.
 * - Réussi pendant une révision (ou si la question était à revoir) : boîte suivante.
 * - Réussi hors révision alors qu'elle n'est pas due : pas de changement de boîte.
 */
export function updateStat(prev: AnswerStat | undefined, correct: boolean, today: string, count = true): AnswerStat {
  const s = { ...(prev ?? emptyStat()) };
  // count = false : « rejouer mes erreurs » fait avancer la révision sans fausser la précision affichée.
  if (count) s.seen++;
  if (!correct) {
    if (count) s.wrong++;
    s.box = 1;
    s.dueDay = addDays(today, INTERVALS[1]);
    return s;
  }
  if (count) s.correct++;
  if (isDue(s, today)) {
    s.box++;
    s.dueDay = s.box >= MASTERED ? null : addDays(today, INTERVALS[s.box]);
  }
  return s;
}

export function dueIds(answers: Record<string, AnswerStat>, today: string): string[] {
  return Object.entries(answers)
    .filter(([, s]) => isDue(s, today))
    .sort(([, a], [, b]) => (a.dueDay! < b.dueDay! ? -1 : a.dueDay! > b.dueDay! ? 1 : a.box - b.box))
    .map(([id]) => id);
}
