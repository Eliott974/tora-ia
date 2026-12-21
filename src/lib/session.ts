// Fin d'une partie (niveau, « rejouer mes erreurs », révisions, défi du jour).
// Fonction pure et testée : XP, progression, série, objectif quotidien, coffres, gels, statistiques, badges.
import type { Outcome, Save } from './types';
import { levelXp, XP, BOSS_PASS, type PlayMode, type SessionTally } from './xp';
import { applyLevelResult, applyPracticeResult } from './progress';
import { updateStat } from './leitner';
import { recordActivity, grantFreezes, type StreakChange } from './streak';
import { unlockBadges, type Badge } from './badges';
import { localDay } from './dates';

export interface SessionInput {
  mode: PlayMode;
  level?: { id: string; boss: boolean };
  tally: SessionTally;
  outcomes: Outcome[];
  seconds: number; // temps actif passé dans la partie
  now: Date;
  /** Début de la partie : c'est ce jour-là qui compte (une partie finie après minuit reste sur la veille). */
  startedAt?: Date;
}

export interface SessionSummary {
  save: Save;
  xpLines: { label: string; xp: number }[];
  xpTotal: number;
  replayHalved: boolean;
  bossFailed: boolean;
  streak: StreakChange;
  goalReachedNow: boolean;
  chestsEarned: number;
  freezesGranted: number;
  badges: Badge[];
}

export const FAST_PERFECT_SECONDS = 180;
export const MAX_SECONDS_PER_SESSION = 3600;

export function finishSession(prev: Save, input: SessionInput): SessionSummary {
  const { mode, tally, outcomes, now } = input;
  const day = localDay(input.startedAt ?? now);
  let save = prev;
  const xpLines: { label: string; xp: number }[] = [];
  let xpTotal = 0;
  let replayHalved = false;
  let bossFailed = false;

  // 1) Résultat propre au type de partie.
  if (mode === 'level' && input.level) {
    const lv = input.level;
    const already = !!prev.levels[lv.id]?.completed;
    const x = levelXp(tally, { boss: lv.boss, alreadyCompleted: already });
    xpLines.push({ label: 'Bonnes réponses et combos', xp: x.answers });
    if (x.completion) xpLines.push({ label: 'Niveau terminé', xp: x.completion });
    if (x.perfect) xpLines.push({ label: 'Sans faute', xp: x.perfect });
    if (x.boss) xpLines.push({ label: 'Boss vaincu', xp: x.boss });
    replayHalved = x.replayHalved;
    xpTotal = x.total;
    bossFailed = lv.boss && (tally.total ? tally.correct / tally.total : 0) < BOSS_PASS;
    save = applyLevelResult(save, {
      levelId: lv.id, boss: lv.boss, correct: tally.correct, total: tally.total, xp: xpTotal, answers: outcomes, day,
    });
    // Boss réussi après un échec précédent.
    if (lv.boss && !already && save.levels[lv.id]?.completed && (prev.levels[lv.id]?.attempts ?? 0) >= 1) {
      save = { ...save, stats: { ...save.stats, bossComeback: true } };
    }
    if (tally.total > 0 && tally.correct === tally.total && input.seconds > 0 && input.seconds < FAST_PERFECT_SECONDS) {
      save = { ...save, stats: { ...save.stats, fastPerfect: true } };
    }
  } else if (mode === 'practice') {
    xpTotal = tally.xp;
    xpLines.push({ label: 'Erreurs corrigées', xp: xpTotal });
    save = applyPracticeResult(save, outcomes, xpTotal, day);
  } else if (mode === 'review') {
    xpTotal = tally.xp;
    xpLines.push({ label: 'Révisions réussies', xp: xpTotal });
    const answers = { ...save.answers };
    for (const o of outcomes) answers[o.exerciseId] = updateStat(answers[o.exerciseId], o.correct, day);
    save = { ...save, answers, player: { ...save.player, xp: save.player.xp + xpTotal },
      stats: { ...save.stats, reviewsCorrect: save.stats.reviewsCorrect + tally.correct } };
  } else if (mode === 'challenge') {
    // Seule la première tentative du jour compte (score, badge, XP). Rejouer = entraînement libre, sans XP.
    const firstToday = save.stats.dailyChallenges[day] === undefined;
    if (firstToday) {
      xpLines.push({ label: 'Bonnes réponses et combos', xp: tally.xp });
      xpLines.push({ label: 'Défi du jour relevé', xp: XP.challengeDone });
      xpTotal = tally.xp + XP.challengeDone;
      const answers = { ...save.answers };
      for (const o of outcomes) answers[o.exerciseId] = updateStat(answers[o.exerciseId], o.correct, day);
      save = {
        ...save, answers, player: { ...save.player, xp: save.player.xp + xpTotal },
        stats: { ...save.stats, dailyChallenges: { ...save.stats.dailyChallenges, [day]: tally.correct } },
      };
    } else {
      xpLines.push({ label: 'Défi déjà relevé aujourd\'hui : entraînement libre', xp: 0 });
    }
  }

  // 2) Statistiques communes (un défi rejoué ne compte pas pour les combos ni les types réussis).
  const notAnswersOnly = !(mode === 'challenge' && xpTotal === 0);
  const typesCorrect = { ...save.stats.typesCorrect };
  if (notAnswersOnly) for (const o of outcomes) if (o.correct) typesCorrect[o.type] = (typesCorrect[o.type] ?? 0) + 1;
  const hour = now.getHours();
  save = {
    ...save,
    stats: {
      ...save.stats,
      typesCorrect,
      bestCombo: notAnswersOnly ? Math.max(save.stats.bestCombo, tally.bestCombo) : save.stats.bestCombo,
      earlyBird: save.stats.earlyBird || (hour >= 5 && hour < 7),
      nightOwl: save.stats.nightOwl || hour >= 23,
    },
  };

  // 3) Série (et gels consommés si des jours ont été manqués).
  const streak = recordActivity(save, day);
  save = streak.save;
  if (streak.daysAway >= 8) save = { ...save, stats: { ...save.stats, comebacks: save.stats.comebacks + 1 } };

  // 4) Objectif quotidien : temps actif, coffre la première fois qu'il est atteint dans la journée.
  const seconds = Math.max(0, Math.min(MAX_SECONDS_PER_SESSION, Math.round(input.seconds)));
  const before = save.player.activeSecondsByDay[day] ?? 0;
  const after = before + seconds;
  const goal = save.settings.dailyGoalMin * 60;
  const goalReachedNow = after >= goal && !save.stats.goalMetDays.includes(day);
  save = { ...save, player: { ...save.player, activeSecondsByDay: { ...save.player.activeSecondsByDay, [day]: after } } };
  let chestsEarned = 0;
  if (goalReachedNow) {
    chestsEarned++;
    save = { ...save, chests: save.chests + 1, stats: { ...save.stats, goalMetDays: [...save.stats.goalMetDays, day].sort() } };
  }
  // Coffre aussi pour un boss réussi pour la première fois.
  if (mode === 'level' && input.level?.boss && !prev.levels[input.level.id]?.completed && save.levels[input.level.id]?.completed) {
    chestsEarned++;
    save = { ...save, chests: save.chests + 1 };
  }

  // 5) Gels gagnés par paliers d'XP, puis badges.
  const g = grantFreezes(save);
  save = g.save;
  const b = unlockBadges(save, now);
  save = b.save;

  return { save, xpLines, xpTotal, replayHalved, bossFailed, streak, goalReachedNow, chestsEarned, freezesGranted: g.granted, badges: b.unlocked };
}
