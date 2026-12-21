// Badges et succès. Chaque badge se vérifie à partir de la sauvegarde seule.
import type { ExerciseType, Save } from './types';
import { MASTERED } from './leitner';
import { addDays } from './dates';

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string; // nom d'icône (components/Icon)
  check: (s: Save) => boolean;
}

const ALL_TYPES: ExerciseType[] = ['qcm', 'vrai-faux', 'ordre', 'relier', 'trous', 'erreur', 'comparaison', 'cas', 'diagnostic', 'estimation'];
const completed = (s: Save) => Object.values(s.levels).filter((l) => l.completed).length;
const perfect = (s: Save) => Object.values(s.levels).filter((l) => l.perfect).length;
const isBoss = (id: string) => /-n11$/.test(id);
const mastered = (s: Save) => Object.values(s.answers).filter((a) => a.box >= MASTERED).length;
const challenges = (s: Save) => Object.keys(s.stats.dailyChallenges).length;

/** Plus longue suite de jours consécutifs où l'objectif quotidien a été atteint. */
export function longestGoalRun(days: string[]): number {
  const set = new Set(days);
  let best = 0;
  for (const d of set) {
    if (set.has(addDays(d, -1))) continue; // pas le début d'une suite
    let n = 1;
    while (set.has(addDays(d, n))) n++;
    best = Math.max(best, n);
  }
  return best;
}

const WORLD_NAMES = ['Fondations des LLM', 'Prompt engineering', 'Agents et skills', 'RAG', 'Outils et MCP', 'Évaluation', 'Sécurité', 'Claude Code', 'Infra locale', 'Former et accompagner'];

export const BADGES: Badge[] = [
  // Séries
  ...[3, 7, 14, 30, 60, 100, 365].map((n) => ({
    id: `serie-${n}`, title: `Série de ${n} jours`, description: `Entraîne-toi ${n} jours d'affilée.`, icon: 'flame',
    check: (s: Save) => s.player.streak.best >= n,
  })),
  // Mondes terminés
  ...WORLD_NAMES.map((name, i) => ({
    id: `monde-${i + 1}`, title: `Monde ${i + 1} conquis`, description: `Réussis le boss du monde « ${name} ».`, icon: 'crown',
    check: (s: Save) => !!s.levels[`m${String(i + 1).padStart(2, '0')}-n11`]?.completed,
  })),
  // Niveaux terminés
  { id: 'premier-pas', title: 'Premier pas', description: 'Termine ton premier niveau.', icon: 'check', check: (s) => completed(s) >= 1 },
  ...[10, 25, 50, 110].map((n) => ({
    id: `niveaux-${n}`, title: n === 110 ? 'Parcours complet' : `${n} niveaux`, description: `Termine ${n} niveaux.`, icon: 'map',
    check: (s: Save) => completed(s) >= n,
  })),
  // Perfection
  { id: 'parfait-1', title: 'Sans faute', description: 'Termine un niveau sans aucune erreur.', icon: 'star', check: (s) => perfect(s) >= 1 },
  { id: 'parfait-10', title: 'Perfectionniste', description: 'Termine 10 niveaux sans faute.', icon: 'star', check: (s) => perfect(s) >= 10 },
  { id: 'parfait-50', title: 'Précision chirurgicale', description: 'Termine 50 niveaux sans faute.', icon: 'star', check: (s) => perfect(s) >= 50 },
  { id: 'boss-parfait', title: 'Boss écrasé', description: 'Réussis un boss sans aucune erreur.', icon: 'crown',
    check: (s) => Object.entries(s.levels).some(([id, l]) => isBoss(id) && l.perfect) },
  { id: 'boss-perseverant', title: 'Persévérant', description: 'Réussis un boss après l\'avoir raté au moins une fois.', icon: 'shield', check: (s) => s.stats.bossComeback },
  // Combos et vitesse
  ...[5, 10, 20].map((n) => ({
    id: `combo-${n}`, title: `Combo ×${n}`, description: `Enchaîne ${n} bonnes réponses d'affilée.`, icon: 'bolt',
    check: (s: Save) => s.stats.bestCombo >= n,
  })),
  { id: 'eclair', title: 'Éclair', description: 'Termine un niveau sans faute en moins de 3 minutes.', icon: 'bolt', check: (s) => s.stats.fastPerfect },
  // Régularité
  { id: 'objectif-1', title: 'Objectif atteint', description: 'Atteins ton objectif quotidien.', icon: 'target', check: (s) => s.stats.goalMetDays.length >= 1 },
  { id: 'objectif-7', title: 'Semaine parfaite', description: 'Atteins ton objectif quotidien 7 jours d\'affilée.', icon: 'target', check: (s) => longestGoalRun(s.stats.goalMetDays) >= 7 },
  { id: 'objectif-30', title: 'Discipline', description: 'Atteins ton objectif quotidien 30 jours (au total).', icon: 'target', check: (s) => s.stats.goalMetDays.length >= 30 },
  { id: 'gel-sauveur', title: 'Sauvé par la glace', description: 'Un gel de série a protégé ta série.', icon: 'snow', check: (s) => s.stats.freezesUsed >= 1 },
  { id: 'retour', title: 'Le retour', description: 'Reviens t\'entraîner après au moins 7 jours d\'absence.', icon: 'refresh', check: (s) => s.stats.comebacks >= 1 },
  { id: 'leve-tot', title: 'Lève-tôt', description: 'Termine une partie avant 7 h du matin.', icon: 'star', check: (s) => s.stats.earlyBird },
  { id: 'oiseau-de-nuit', title: 'Oiseau de nuit', description: 'Termine une partie après 23 h.', icon: 'star', check: (s) => s.stats.nightOwl },
  // Révisions
  ...[10, 50, 200].map((n) => ({
    id: `revision-${n}`, title: `${n} révisions réussies`, description: `Réussis ${n} questions dans tes révisions du jour.`, icon: 'refresh',
    check: (s: Save) => s.stats.reviewsCorrect >= n,
  })),
  ...[25, 100].map((n) => ({
    id: `maitrise-${n}`, title: `${n} notions maîtrisées`, description: `Fais passer ${n} questions ratées jusqu'à « maîtrisée ».`, icon: 'shield',
    check: (s: Save) => mastered(s) >= n,
  })),
  // Défi du jour
  { id: 'defi-1', title: 'Défi relevé', description: 'Termine un défi du jour.', icon: 'target', check: (s) => challenges(s) >= 1 },
  { id: 'defi-7', title: 'Défieur', description: 'Termine 7 défis du jour.', icon: 'target', check: (s) => challenges(s) >= 7 },
  { id: 'defi-30', title: 'Défieur chevronné', description: 'Termine 30 défis du jour.', icon: 'target', check: (s) => challenges(s) >= 30 },
  { id: 'defi-parfait', title: 'Défi parfait', description: 'Réussis les 5 questions d\'un défi du jour.', icon: 'star',
    check: (s) => Object.values(s.stats.dailyChallenges).some((n) => n >= 5) },
  // Variété
  { id: 'polyvalent', title: 'Polyvalent', description: 'Réussis au moins une question de chacun des 10 types d\'exercices.', icon: 'star',
    check: (s) => ALL_TYPES.every((t) => (s.stats.typesCorrect[t] ?? 0) >= 1) },
  // XP
  ...[1000, 5000, 20000].map((n) => ({
    id: `xp-${n}`, title: `${n.toLocaleString('fr-FR')} XP`, description: `Cumule ${n.toLocaleString('fr-FR')} points d'expérience.`, icon: 'bolt',
    check: (s: Save) => s.player.xp >= n,
  })),
  // Coffres, sauvegarde
  { id: 'coffre-1', title: 'Chasseur de trésor', description: 'Ouvre ton premier coffre.', icon: 'chest', check: (s) => s.stats.chestsOpened >= 1 },
  { id: 'coffre-10', title: 'Collectionneur', description: 'Ouvre 10 coffres.', icon: 'chest', check: (s) => s.stats.chestsOpened >= 10 },
  { id: 'prudent', title: 'Prudent', description: 'Exporte une sauvegarde de ta progression.', icon: 'download', check: (s) => s.lastExportAt !== null },
];

/** Débloque les badges nouvellement mérités. Renvoie la nouvelle sauvegarde et la liste des nouveaux badges. */
export function unlockBadges(save: Save, now: Date): { save: Save; unlocked: Badge[] } {
  const unlocked = BADGES.filter((b) => !save.badges[b.id] && b.check(save));
  if (!unlocked.length) return { save, unlocked };
  const badges = { ...save.badges };
  for (const b of unlocked) badges[b.id] = now.toISOString();
  return { save: { ...save, badges }, unlocked };
}
