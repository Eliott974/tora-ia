// Format de sauvegarde : valeurs par défaut, migrations de version, nettoyage d'un fichier importé.
// Règle de sécurité : on ne copie JAMAIS un objet importé tel quel. On reconstruit une sauvegarde
// neuve et on n'y recopie que des champs vérifiés (types, bornes, format des clés).
import type { AnswerStat, ExerciseType, LevelProgress, Save, Settings, Stats } from './types';

export const SAVE_VERSION = 2;
export const FREEZE_EVERY_XP = 500;
export const MAX_FREEZES = 2;

export function defaultSettings(): Settings {
  return { dailyGoalMin: 10, theme: 'auto', textScale: 1, sound: true, haptics: true, reminderTime: '19:00', reducedMotion: false };
}

export function defaultStats(): Stats {
  return {
    bestCombo: 0, reviewsCorrect: 0, dailyChallenges: {}, typesCorrect: {}, fastPerfect: false, earlyBird: false,
    nightOwl: false, comebacks: 0, freezesUsed: 0, chestsOpened: 0, bossComeback: false, goalMetDays: [],
  };
}

export function defaultSave(now: Date = new Date()): Save {
  return {
    version: SAVE_VERSION,
    createdAt: now.toISOString(),
    settings: defaultSettings(),
    player: { xp: 0, freezes: 0, freezeMilestones: 0, streak: { current: 0, best: 0, lastActiveDay: null }, activeSecondsByDay: {} },
    stats: defaultStats(),
    levels: {},
    answers: {},
    badges: {},
    cosmetics: { owned: ['fur-orange'], equipped: { fur: 'fur-orange', accessory: null } },
    chests: 0,
    lastExportAt: null,
  };
}

// Migrations : MIGRATIONS[n] transforme une sauvegarde de version n en version n+1.
// Ajouter une entrée à chaque changement de format, et un test correspondant.
type Migration = (old: Record<string, unknown>) => Record<string, unknown>;
export const MIGRATIONS: Record<number, Migration> = {
  // v1 → v2 : ajout des statistiques (badges) et du suivi des paliers de gel.
  // Les paliers déjà franchis sont considérés comme récompensés : pas de gels rétroactifs.
  1: (s) => {
    const player = isObj(s.player) ? s.player : {};
    const xp = typeof player.xp === 'number' && Number.isFinite(player.xp) ? player.xp : 0;
    return { ...s, version: 2, player: { ...player, freezeMilestones: Math.floor(Math.max(0, xp) / FREEZE_EVERY_XP) }, stats: defaultStats() };
  },
};

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const LEVEL_KEY_RE = /^m(0[1-9]|10)-n(0[1-9]|1[0-2])$/;
const EX_KEY_RE = /^m(0[1-9]|10)-n(0[1-9]|1[0-2])-e(0[1-9]|1[0-5])$/;
const ID_RE = /^[a-z0-9-]{1,40}$/;
const TYPE_RE = /^(qcm|vrai-faux|ordre|relier|trous|erreur|comparaison|cas|diagnostic|estimation)$/;
const MAX_ENTRIES = 5000;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, min: number, max: number, def: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def;
const int = (v: unknown, min: number, max: number, def: number): number => Math.round(num(v, min, max, def));
const bool = (v: unknown, def: boolean): boolean => (typeof v === 'boolean' ? v : def);
const day = (v: unknown): string | null => (typeof v === 'string' && DAY_RE.test(v) ? v : null);
const iso = (v: unknown, def: string): string => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) && v.length < 40 ? v : def);

function entries(v: unknown, keyRe: RegExp): [string, unknown][] {
  if (!isObj(v)) return [];
  return Object.keys(v).filter((k) => keyRe.test(k)).slice(0, MAX_ENTRIES).map((k) => [k, v[k]]);
}

/** Applique les migrations successives. Lève une erreur si la version est inconnue ou plus récente. */
export function migrate(raw: Record<string, unknown>): Record<string, unknown> {
  let s = raw;
  let v = typeof s.version === 'number' ? s.version : 0;
  if (v > SAVE_VERSION) throw new Error(`Sauvegarde créée par une version plus récente de l'appli (format ${v}).`);
  if (v < 1) throw new Error('Format de sauvegarde inconnu.');
  while (v < SAVE_VERSION) {
    const m = MIGRATIONS[v];
    if (!m) throw new Error(`Migration manquante depuis le format ${v}.`);
    s = m(s);
    v++;
  }
  return s;
}

/** Transforme n'importe quelle valeur (fichier importé, base locale) en sauvegarde sûre et complète. */
export function sanitizeSave(input: unknown): Save {
  if (!isObj(input)) throw new Error("Ce fichier n'est pas une sauvegarde Tora IA.");
  const raw = migrate(input);
  const d = defaultSave();
  const out = defaultSave();
  out.createdAt = iso(raw.createdAt, d.createdAt);

  const st = isObj(raw.settings) ? raw.settings : {};
  out.settings = {
    dailyGoalMin: ([5, 10, 15] as const).find((x) => x === st.dailyGoalMin) ?? d.settings.dailyGoalMin,
    theme: (['auto', 'clair', 'sombre'] as const).find((x) => x === st.theme) ?? d.settings.theme,
    textScale: ([0, 1, 2, 3] as const).find((x) => x === st.textScale) ?? d.settings.textScale,
    sound: bool(st.sound, d.settings.sound),
    haptics: bool(st.haptics, d.settings.haptics),
    reminderTime: typeof st.reminderTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(st.reminderTime) ? st.reminderTime : d.settings.reminderTime,
    reducedMotion: bool(st.reducedMotion, d.settings.reducedMotion),
  };

  const p = isObj(raw.player) ? raw.player : {};
  const sk = isObj(p.streak) ? p.streak : {};
  out.player.xp = int(p.xp, 0, 10_000_000, 0);
  out.player.freezes = int(p.freezes, 0, MAX_FREEZES, 0);
  out.player.freezeMilestones = int(p.freezeMilestones, 0, 100_000, Math.floor(out.player.xp / FREEZE_EVERY_XP));
  out.player.streak = {
    current: int(sk.current, 0, 100_000, 0),
    best: int(sk.best, 0, 100_000, 0),
    lastActiveDay: day(sk.lastActiveDay),
  };
  if (out.player.streak.best < out.player.streak.current) out.player.streak.best = out.player.streak.current;
  for (const [k, v] of entries(p.activeSecondsByDay, DAY_RE)) out.player.activeSecondsByDay[k] = int(v, 0, 86_400, 0);

  for (const [k, v] of entries(raw.levels, LEVEL_KEY_RE)) {
    if (!isObj(v)) continue;
    const lp: LevelProgress = {
      completed: bool(v.completed, false),
      bestScore: num(v.bestScore, 0, 1, 0),
      perfect: bool(v.perfect, false),
      attempts: int(v.attempts, 0, 100_000, 0),
      lastPlayed: day(v.lastPlayed) ?? '1970-01-01',
    };
    out.levels[k] = lp;
  }
  for (const [k, v] of entries(raw.answers, EX_KEY_RE)) {
    if (!isObj(v)) continue;
    const a: AnswerStat = {
      seen: int(v.seen, 0, 100_000, 0),
      correct: int(v.correct, 0, 100_000, 0),
      wrong: int(v.wrong, 0, 100_000, 0),
      box: int(v.box, 0, 6, 0),
      dueDay: day(v.dueDay),
    };
    out.answers[k] = a;
  }
  for (const [k, v] of entries(raw.badges, ID_RE)) out.badges[k] = iso(v, d.createdAt);

  const st2 = isObj(raw.stats) ? raw.stats : {};
  out.stats = {
    bestCombo: int(st2.bestCombo, 0, 100_000, 0),
    reviewsCorrect: int(st2.reviewsCorrect, 0, 10_000_000, 0),
    dailyChallenges: Object.fromEntries(entries(st2.dailyChallenges, DAY_RE).map(([k, v]) => [k, int(v, 0, 5, 0)])),
    typesCorrect: Object.fromEntries(
      entries(st2.typesCorrect, TYPE_RE).map(([k, v]) => [k, int(v, 0, 10_000_000, 0)]),
    ) as Partial<Record<ExerciseType, number>>,
    fastPerfect: bool(st2.fastPerfect, false),
    earlyBird: bool(st2.earlyBird, false),
    nightOwl: bool(st2.nightOwl, false),
    comebacks: int(st2.comebacks, 0, 100_000, 0),
    freezesUsed: int(st2.freezesUsed, 0, 100_000, 0),
    chestsOpened: int(st2.chestsOpened, 0, 100_000, 0),
    bossComeback: bool(st2.bossComeback, false),
    goalMetDays: Array.isArray(st2.goalMetDays)
      ? Array.from(new Set(st2.goalMetDays.filter((x): x is string => typeof x === 'string' && DAY_RE.test(x)))).sort().slice(-MAX_ENTRIES)
      : [],
  };

  const c = isObj(raw.cosmetics) ? raw.cosmetics : {};
  const owned = Array.isArray(c.owned) ? c.owned.filter((x): x is string => typeof x === 'string' && ID_RE.test(x)).slice(0, 500) : [];
  out.cosmetics.owned = Array.from(new Set(['fur-orange', ...owned]));
  const eq = isObj(c.equipped) ? c.equipped : {};
  const fur = typeof eq.fur === 'string' && out.cosmetics.owned.includes(eq.fur) ? eq.fur : 'fur-orange';
  const acc = typeof eq.accessory === 'string' && out.cosmetics.owned.includes(eq.accessory) ? eq.accessory : null;
  out.cosmetics.equipped = { fur, accessory: acc };
  out.chests = int(raw.chests, 0, 1000, 0);
  out.lastExportAt = typeof raw.lastExportAt === 'string' ? iso(raw.lastExportAt, d.createdAt) : null;
  return out;
}

// ---------- Fichier d'export ----------

export const EXPORT_APP = 'tora-ia';

export function buildExport(save: Save, now: Date = new Date()): string {
  return JSON.stringify({ app: EXPORT_APP, exportedAt: now.toISOString(), save }, null, 2);
}

export function parseExport(text: string): Save {
  if (text.length > 5_000_000) throw new Error('Fichier trop volumineux pour être une sauvegarde.');
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Ce fichier n'est pas lisible (JSON invalide).");
  }
  if (!isObj(data) || data.app !== EXPORT_APP || !isObj(data.save)) {
    throw new Error("Ce fichier n'est pas une sauvegarde Tora IA.");
  }
  return sanitizeSave(data.save);
}

export function exportFileName(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `tora-ia-sauvegarde-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
}
