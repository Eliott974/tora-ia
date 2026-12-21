// Statistiques personnelles calculées à partir de la sauvegarde.
import type { Save } from './types';
import { addDays } from './dates';

export interface WorldAccuracy { world: number; correct: number; seen: number }

export function accuracyByWorld(save: Save): WorldAccuracy[] {
  const out: WorldAccuracy[] = Array.from({ length: 10 }, (_, i) => ({ world: i + 1, correct: 0, seen: 0 }));
  for (const [id, a] of Object.entries(save.answers)) {
    const w = Number(id.slice(1, 3));
    if (w >= 1 && w <= 10) {
      out[w - 1].correct += a.correct;
      out[w - 1].seen += a.seen;
    }
  }
  return out;
}

/** Questions les plus ratées (au moins une erreur), triées par taux d'erreur puis par nombre d'erreurs. */
export function weakestExercises(save: Save, n = 5): { id: string; wrong: number; seen: number }[] {
  return Object.entries(save.answers)
    .filter(([, a]) => a.wrong > 0)
    .map(([id, a]) => ({ id, wrong: a.wrong, seen: Math.max(a.seen, a.wrong) }))
    .sort((a, b) => b.wrong / b.seen - a.wrong / a.seen || b.wrong - a.wrong)
    .slice(0, n);
}

export function totalMinutes(save: Save): number {
  return Math.round(Object.values(save.player.activeSecondsByDay).reduce((a, b) => a + b, 0) / 60);
}

/** Calendrier des N dernières semaines : une case par jour, de la plus ancienne à aujourd'hui. */
export function activityCalendar(save: Save, today: string, weeks = 12): { day: string; minutes: number; goal: boolean }[] {
  const n = weeks * 7;
  const goal = new Set(save.stats.goalMetDays);
  return Array.from({ length: n }, (_, i) => {
    const day = addDays(today, i - n + 1);
    return { day, minutes: Math.round((save.player.activeSecondsByDay[day] ?? 0) / 60), goal: goal.has(day) };
  });
}
