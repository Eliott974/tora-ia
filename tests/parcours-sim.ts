// Simule un joueur pendant des mois avec les vraies règles et le vrai contenu (tests unitaires et tests de bout en bout).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Exercise, Level, Outcome, Save, WorldMeta } from '../src/lib/types';
import { defaultSave } from '../src/lib/save';
import { finishSession, type SessionInput } from '../src/lib/session';
import { levelId, nextLevel } from '../src/lib/progress';
import { dueIds } from '../src/lib/leitner';
import { pickChallenge } from '../src/lib/daily';
import { openChest } from '../src/lib/chests';
import { newTally, tallyAnswer, type PlayMode } from '../src/lib/xp';
import { addDays } from '../src/lib/dates';
import { seededRng } from '../src/lib/random';

const CONTENT = join(process.cwd(), 'content');
const read = (p: string) => JSON.parse(readFileSync(join(CONTENT, p), 'utf8'));
export const WORLDS: WorldMeta[] = read('mondes.json').worlds;
export const LEVELS = new Map<string, Level>();
for (const w of WORLDS) {
  w.levels.forEach((_, i) => {
    const two = (n: number) => String(n).padStart(2, '0');
    LEVELS.set(levelId(w.number, i + 1), read(`monde-${two(w.number)}/niveau-${two(i + 1)}.json`));
  });
}
const EXERCISES = new Map<string, Exercise>([...LEVELS.values()].flatMap((l) => l.exercises.map((e) => [e.id, e] as const)));

export interface Player {
  days: number;
  start?: string;
  seed: string;
  /** Probabilité de bien répondre. */
  skill: number;
  /** Temps par question, lecture comprise (15 s par défaut). */
  secondsPerQuestion?: number;
  /** Jours sans jouer (0 = premier jour). */
  absent?: (day: number) => boolean;
  /** Appelé après chaque partie. */
  onSession?: (save: Save, day: string) => void;
}

export function simulate(p: Player): { save: Save; finishedOnDay: number | null; maxDue: number } {
  const rng = seededRng(p.seed);
  let save = defaultSave(new Date(`${p.start ?? '2026-01-05'}T08:00:00`));
  let finishedOnDay: number | null = null;
  let maxDue = 0;
  const built = new Set(LEVELS.keys());
  for (let d = 0; d < p.days; d++) {
    if (p.absent?.(d)) continue;
    const day = addDays(p.start ?? '2026-01-05', d);
    const hour = [6, 12, 18, 23][d % 4];
    const play = (mode: PlayMode, exercises: Exercise[], level?: SessionInput['level']) => {
      let tally = newTally();
      const outcomes: Outcome[] = exercises.map((e) => {
        const correct = rng() < p.skill;
        tally = tallyAnswer(tally, correct, mode);
        return { exerciseId: e.id, correct, type: e.type };
      });
      save = finishSession(save, { mode, level, tally, outcomes, seconds: exercises.length * (p.secondsPerQuestion ?? 15), now: new Date(`${day}T${String(hour).padStart(2, '0')}:10:00`) }).save;
      p.onSession?.(save, day);
    };
    const due = dueIds(save.answers, day);
    maxDue = Math.max(maxDue, due.length);
    if (due.length) play('review', due.slice(0, 15).map((id) => EXERCISES.get(id)!));
    const next = nextLevel(save, WORLDS, built);
    if (next) {
      const lv = LEVELS.get(next)!;
      play('level', lv.exercises, { id: next, boss: lv.boss });
    } else finishedOnDay ??= d;
    const known = [...LEVELS.values()].filter((l) => save.levels[l.id]?.completed).flatMap((l) => l.exercises.map((e) => e.id));
    if (known.length) play('challenge', pickChallenge(known, day).map((id) => EXERCISES.get(id)!));
    while (save.chests) save = openChest(save, rng)!.save;
  }
  return { save, finishedOnDay, maxDue };
}
