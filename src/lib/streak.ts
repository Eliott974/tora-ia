// Série quotidienne et gels de série.
import type { Save } from './types';
import { diffDays } from './dates';
import { FREEZE_EVERY_XP, MAX_FREEZES } from './save';

/**
 * Série affichée aujourd'hui, avant toute activité du jour.
 * - Activité hier ou aujourd'hui : la série tient.
 * - Jours manqués couverts par les gels disponibles : la série tient (les gels seront consommés à la prochaine activité).
 * - Sinon : la série est perdue (0), mais le record reste.
 */
export function displayedStreak(save: Save, today: string): number {
  const { current, lastActiveDay } = save.player.streak;
  if (!lastActiveDay) return 0;
  const gap = diffDays(lastActiveDay, today);
  if (gap <= 1) return current;
  return gap - 1 <= save.player.freezes ? current : 0;
}

/** Nombre de gels qui seront consommés si une activité a lieu aujourd'hui. */
export function freezesNeeded(save: Save, today: string): number {
  const last = save.player.streak.lastActiveDay;
  if (!last) return 0;
  const gap = diffDays(last, today);
  return gap > 1 && gap - 1 <= save.player.freezes ? gap - 1 : 0;
}

export interface StreakChange {
  save: Save;
  extended: boolean; // premier jour d'activité aujourd'hui : la série a augmenté
  freezesUsed: number;
  broken: boolean; // la série précédente était perdue et repart à 1
  daysAway: number; // jours depuis la dernière activité
}

/** Enregistre une activité aujourd'hui (fin d'un niveau, d'une révision ou du défi). */
export function recordActivity(save: Save, today: string): StreakChange {
  const s = save.player.streak;
  const last = s.lastActiveDay;
  const gap = last ? diffDays(last, today) : Infinity;
  // Déjà actif aujourd'hui : rien ne change.
  if (gap === 0) return { save, extended: false, freezesUsed: 0, broken: false, daysAway: 0 };
  // Dernière activité « dans le futur » (horloge avancée puis corrigée) : on ramène la date à aujourd'hui,
  // sans toucher à la série, pour ne pas la geler jusqu'à cette date.
  if (gap < 0) {
    return { save: { ...save, player: { ...save.player, streak: { ...s, lastActiveDay: today } } }, extended: false, freezesUsed: 0, broken: false, daysAway: 0 };
  }
  let current: number;
  let freezes = save.player.freezes;
  let used = 0;
  let broken = false;
  if (gap === 1) current = s.current + 1;
  else if (gap !== Infinity && gap - 1 <= freezes) {
    used = gap - 1;
    freezes -= used;
    current = s.current + 1;
  } else {
    broken = s.current > 0;
    current = 1;
  }
  return {
    save: {
      ...save,
      player: { ...save.player, freezes, streak: { current, best: Math.max(s.best, current), lastActiveDay: today } },
      stats: { ...save.stats, freezesUsed: save.stats.freezesUsed + used },
    },
    extended: true,
    freezesUsed: used,
    broken,
    daysAway: gap === Infinity ? 0 : gap,
  };
}

/** Accorde un gel par palier de 500 XP franchi (2 au maximum en réserve). */
export function grantFreezes(save: Save): { save: Save; granted: number } {
  const milestones = Math.floor(save.player.xp / FREEZE_EVERY_XP);
  const fresh = milestones - save.player.freezeMilestones;
  if (fresh <= 0) return { save, granted: 0 };
  const freezes = Math.min(MAX_FREEZES, save.player.freezes + fresh);
  return {
    save: { ...save, player: { ...save.player, freezes, freezeMilestones: milestones } },
    granted: freezes - save.player.freezes,
  };
}
