// Déblocage des niveaux et enregistrement des résultats (fonctions pures, sans effet de bord).
import type { Save, WorldMeta } from './types';
import { BOSS_PASS } from './xp';
import { updateStat } from './leitner';

export const levelId = (world: number, n: number) => `m${String(world).padStart(2, '0')}-n${String(n).padStart(2, '0')}`;

export type LevelState = 'locked' | 'available' | 'completed' | 'perfect';

export function isWorldUnlocked(save: Save, worlds: WorldMeta[], world: number): boolean {
  if (world <= 1) return true;
  const prev = worlds[world - 2];
  if (!prev) return false;
  const boss = save.levels[levelId(prev.number, prev.levels.length)];
  return !!boss && boss.completed && boss.bestScore >= BOSS_PASS;
}

export function levelState(save: Save, worlds: WorldMeta[], world: number, n: number): LevelState {
  const p = save.levels[levelId(world, n)];
  if (p?.completed) return p.perfect ? 'perfect' : 'completed';
  if (!isWorldUnlocked(save, worlds, world)) return 'locked';
  if (n === 1) return 'available';
  const prev = save.levels[levelId(world, n - 1)];
  return prev?.completed ? 'available' : 'locked';
}

/** Le prochain niveau à jouer (premier niveau disponible non terminé), ou null. */
export function nextLevel(save: Save, worlds: WorldMeta[], built: Set<string>): string | null {
  for (const w of worlds) {
    for (let n = 1; n <= w.levels.length; n++) {
      const id = levelId(w.number, n);
      if (levelState(save, worlds, w.number, n) === 'available' && built.has(id)) return id;
    }
  }
  return null;
}

export interface LevelResult {
  levelId: string;
  boss: boolean;
  correct: number;
  total: number;
  xp: number;
  answers: { exerciseId: string; correct: boolean }[];
  day: string;
}

export function applyLevelResult(save: Save, r: LevelResult): Save {
  const score = r.total ? r.correct / r.total : 0;
  const passed = !r.boss || score >= BOSS_PASS;
  const prev = save.levels[r.levelId];
  const next: Save = { ...save, levels: { ...save.levels }, answers: { ...save.answers }, player: { ...save.player } };
  next.levels[r.levelId] = {
    completed: (prev?.completed ?? false) || passed,
    bestScore: Math.max(prev?.bestScore ?? 0, score),
    perfect: (prev?.perfect ?? false) || (r.total > 0 && r.correct === r.total),
    attempts: (prev?.attempts ?? 0) + 1,
    lastPlayed: r.day,
  };
  for (const a of r.answers) next.answers[a.exerciseId] = updateStat(next.answers[a.exerciseId], a.correct, r.day);
  next.player.xp = save.player.xp + r.xp;
  return next;
}

/** « Rejouer mes erreurs » : met à jour les révisions et les XP, sans toucher à l'état du niveau. */
export function applyPracticeResult(save: Save, answers: { exerciseId: string; correct: boolean }[], xp: number, day: string): Save {
  const next: Save = { ...save, answers: { ...save.answers }, player: { ...save.player, xp: save.player.xp + xp } };
  for (const a of answers) next.answers[a.exerciseId] = updateStat(next.answers[a.exerciseId], a.correct, day, false);
  return next;
}
