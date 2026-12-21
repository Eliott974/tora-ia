// Fin d'une partie (niveau ou « rejouer mes erreurs ») : calcule les XP et la nouvelle sauvegarde.
// Fonction pure, testée, appelée par l'écran de niveau.
import type { Save } from './types';
import { levelXp, type LevelXp, type SessionTally } from './xp';
import { applyLevelResult, applyPracticeResult } from './progress';

export interface SessionEnd {
  save: Save;
  xp: LevelXp;
}

export function finishSession(
  save: Save,
  level: { id: string; boss: boolean },
  tally: SessionTally,
  outcomes: { exerciseId: string; correct: boolean }[],
  practice: boolean,
  day: string,
): SessionEnd {
  if (practice) {
    return {
      save: applyPracticeResult(save, outcomes, tally.xp, day),
      xp: { answers: tally.xp, completion: 0, perfect: 0, boss: 0, replayHalved: false, total: tally.xp },
    };
  }
  const already = !!save.levels[level.id]?.completed;
  const xp = levelXp(tally, { boss: level.boss, alreadyCompleted: already });
  return {
    save: applyLevelResult(save, {
      levelId: level.id, boss: level.boss, correct: tally.correct, total: tally.total, xp: xp.total, answers: outcomes, day,
    }),
    xp,
  };
}
