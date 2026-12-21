// Types du contenu pédagogique (miroir de content/schema.json) et de la sauvegarde.

export interface Choice { id: string; text: string; correct: boolean; feedback?: string }
export interface Panel { label: string; text: string }

interface Base {
  id: string;
  difficulty: number;
  tags: string[];
  explanation: string;
  trap: string;
  volatile: boolean;
  source: string | null;
  verifiedAt: string | null;
}

export interface QcmEx extends Base { type: 'qcm'; question: string; multiple: boolean; options: Choice[] }
export interface VraiFauxEx extends Base { type: 'vrai-faux'; statement: string; answer: boolean; justifications: Choice[] }
export interface OrdreEx extends Base { type: 'ordre'; question: string; items: { id: string; text: string }[] }
export interface RelierEx extends Base { type: 'relier'; question: string; pairs: { id: string; left: string; right: string }[] }
export interface TrousEx extends Base {
  type: 'trous'; question: string; text: string;
  blanks: { id: string; options: string[]; answer: string }[];
}
export interface ErreurEx extends Base {
  type: 'erreur'; question: string; artifactKind: 'prompt' | 'systeme' | 'schema' | 'config' | 'code';
  lines: { id: string; text: string; error: boolean; feedback?: string }[];
}
export interface ComparaisonEx extends Base { type: 'comparaison'; question: string; a: Panel; b: Panel; options: Choice[] }
export interface CasEx extends Base { type: 'cas'; scenario: string; question: string; options: Choice[] }
export interface DiagnosticEx extends Base { type: 'diagnostic'; question: string; artifact: Panel; options: Choice[] }
export interface EstimationEx extends Base { type: 'estimation'; question: string; options: Choice[] }

export type Exercise =
  | QcmEx | VraiFauxEx | OrdreEx | RelierEx | TrousEx | ErreurEx
  | ComparaisonEx | CasEx | DiagnosticEx | EstimationEx;
export type ExerciseType = Exercise['type'];

export interface Level {
  id: string;
  world: number;
  number: number;
  title: string;
  boss: boolean;
  card: { lines: string[]; example: string };
  exercises: Exercise[];
}

export interface WorldMeta {
  number: number;
  title: string;
  subtitle: string;
  color: string;
  levels: string[];
}

// ---------- Sauvegarde ----------

export type Theme = 'auto' | 'clair' | 'sombre';

export interface Settings {
  dailyGoalMin: 5 | 10 | 15;
  theme: Theme;
  textScale: 0 | 1 | 2 | 3;
  sound: boolean;
  haptics: boolean;
  reminderTime: string; // "HH:MM"
  reducedMotion: boolean;
}

export interface LevelProgress {
  completed: boolean;
  bestScore: number; // 0..1
  perfect: boolean;
  attempts: number;
  lastPlayed: string; // AAAA-MM-JJ
}

export interface AnswerStat {
  seen: number;
  correct: number;
  wrong: number;
  box: number; // 0 = jamais raté ; 1..5 = boîte Leitner ; 6 = maîtrisée
  dueDay: string | null; // AAAA-MM-JJ
}

/** Résultat d'une réponse pendant une partie. */
export interface Outcome { exerciseId: string; correct: boolean; type: ExerciseType }

/** Compteurs utilisés par les badges et les statistiques. */
export interface Stats {
  bestCombo: number;
  reviewsCorrect: number;
  dailyChallenges: Record<string, number>; // jour → nombre de bonnes réponses (sur 5)
  typesCorrect: Partial<Record<ExerciseType, number>>;
  fastPerfect: boolean; // un niveau parfait en moins de 3 minutes
  earlyBird: boolean; // une partie terminée avant 7 h
  nightOwl: boolean; // une partie terminée après 23 h
  comebacks: number; // retours après au moins 7 jours d'absence
  freezesUsed: number;
  chestsOpened: number;
  bossComeback: boolean; // un boss réussi après au moins un échec
  goalMetDays: string[]; // jours où l'objectif quotidien a été atteint
}

export interface Save {
  version: number;
  createdAt: string;
  settings: Settings;
  player: {
    xp: number;
    freezes: number;
    /** Nombre de paliers de 500 XP déjà récompensés par un gel. */
    freezeMilestones: number;
    streak: { current: number; best: number; lastActiveDay: string | null };
    activeSecondsByDay: Record<string, number>;
  };
  stats: Stats;
  levels: Record<string, LevelProgress>;
  answers: Record<string, AnswerStat>;
  badges: Record<string, string>;
  cosmetics: { owned: string[]; equipped: { fur: string; accessory: string | null } };
  chests: number;
  lastExportAt: string | null;
}
