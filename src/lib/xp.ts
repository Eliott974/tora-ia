// XP, combos, niveaux de joueur et titres.

export const XP = {
  correct: 10,
  comboStep: 2,
  comboMax: 10,
  levelDone: 20,
  perfect: 15,
  bossPassed: 50,
  practiceCorrect: 5, // rejouer ses erreurs
  reviewCorrect: 5, // révisions du jour
  challengeDone: 30, // défi du jour terminé (une fois par jour)
} as const;

export type PlayMode = 'level' | 'practice' | 'review' | 'challenge';

export const BOSS_PASS = 0.8;

/** Bonus de combo pour la n-ième bonne réponse d'affilée (n commence à 1). */
export function comboBonus(n: number): number {
  return n >= 3 ? Math.min(XP.comboMax, XP.comboStep * (n - 2)) : 0;
}

export interface SessionTally {
  combo: number;
  bestCombo: number;
  correct: number;
  total: number;
  xp: number;
}

export const newTally = (): SessionTally => ({ combo: 0, bestCombo: 0, correct: 0, total: 0, xp: 0 });

export function tallyAnswer(t: SessionTally, correct: boolean, mode: PlayMode | boolean = 'level'): SessionTally {
  const m: PlayMode = mode === true ? 'practice' : mode === false ? 'level' : mode;
  if (!correct) return { ...t, combo: 0, total: t.total + 1 };
  const combo = t.combo + 1;
  const gain = m === 'practice' ? XP.practiceCorrect : m === 'review' ? XP.reviewCorrect : XP.correct + comboBonus(combo);
  return { combo, bestCombo: Math.max(t.bestCombo, combo), correct: t.correct + 1, total: t.total + 1, xp: t.xp + gain };
}

export interface LevelXp { answers: number; completion: number; perfect: number; boss: number; replayHalved: boolean; total: number }

/** XP finaux d'un niveau. Rejouer un niveau déjà terminé rapporte la moitié. */
export function levelXp(t: SessionTally, opts: { boss: boolean; alreadyCompleted: boolean }): LevelXp {
  const score = t.total ? t.correct / t.total : 0;
  const perfect = t.total > 0 && t.correct === t.total;
  const passed = !opts.boss || score >= BOSS_PASS;
  const parts = {
    answers: t.xp,
    completion: passed ? XP.levelDone : 0,
    perfect: perfect ? XP.perfect : 0,
    boss: opts.boss && passed ? XP.bossPassed : 0,
  };
  const raw = parts.answers + parts.completion + parts.perfect + parts.boss;
  const total = opts.alreadyCompleted ? Math.floor(raw / 2) : raw;
  return { ...parts, replayHalved: opts.alreadyCompleted, total };
}

// Niveau de joueur n atteint à 50·n·(n−1) XP : 0, 100, 300, 600, 1000…
export const MAX_PLAYER_LEVEL = 30;
export function xpForLevel(n: number): number {
  return 50 * n * (n - 1);
}
export function playerLevel(xp: number): number {
  let n = 1;
  while (n < MAX_PLAYER_LEVEL && xp >= xpForLevel(n + 1)) n++;
  return n;
}
export function levelProgress(xp: number): { level: number; into: number; needed: number } {
  const level = playerLevel(xp);
  if (level >= MAX_PLAYER_LEVEL) return { level, into: 1, needed: 1 };
  const base = xpForLevel(level);
  return { level, into: xp - base, needed: xpForLevel(level + 1) - base };
}

export const TITLES: { from: number; title: string }[] = [
  { from: 1, title: 'Apprenti' },
  { from: 3, title: 'Curieux' },
  { from: 5, title: 'Bricoleur de prompts' },
  { from: 8, title: 'Explorateur' },
  { from: 11, title: 'Artisan' },
  { from: 14, title: 'Praticien' },
  { from: 17, title: 'Ingénieur' },
  { from: 20, title: 'Ingénieur confirmé' },
  { from: 24, title: 'Expert' },
  { from: 28, title: 'Architecte IA' },
];
export function titleFor(level: number): string {
  let t = TITLES[0].title;
  for (const x of TITLES) if (level >= x.from) t = x.title;
  return t;
}
