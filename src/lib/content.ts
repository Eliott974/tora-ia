// Chargement du contenu. Chaque niveau est un petit fichier chargé à la demande ;
// le service worker les met tous en cache à l'installation, donc tout marche hors ligne.
import type { Exercise, Level, WorldMeta } from './types';
import mondes from '../../content/mondes.json';

export const WORLDS: WorldMeta[] = (mondes as { worlds: WorldMeta[] }).worlds;

const loaders = import.meta.glob<{ default: Level }>('../../content/monde-*/niveau-*.json');

const byId = new Map<string, () => Promise<{ default: Level }>>();
for (const [path, fn] of Object.entries(loaders)) {
  const m = /monde-(\d{2})\/niveau-(\d{2})\.json$/.exec(path);
  if (m) byId.set(`m${m[1]}-n${m[2]}`, fn);
}

/** Identifiants des niveaux dont le contenu existe déjà. */
export const BUILT_LEVELS = new Set(byId.keys());

export async function loadLevel(id: string): Promise<Level | null> {
  const fn = byId.get(id);
  if (!fn) return null;
  return (await fn()).default;
}

export function worldOf(levelId: string): WorldMeta | undefined {
  const m = /^m(\d{2})-n(\d{2})$/.exec(levelId);
  return m ? WORLDS[Number(m[1]) - 1] : undefined;
}

/** Charge des exercices par identifiant (ex. m01-n02-e07), en regroupant les niveaux à charger. */
export async function loadExercises(ids: string[]): Promise<Exercise[]> {
  const byLevel = new Map<string, string[]>();
  for (const id of ids) {
    const lv = id.slice(0, 7);
    if (!byLevel.has(lv)) byLevel.set(lv, []);
    byLevel.get(lv)!.push(id);
  }
  const found = new Map<string, Exercise>();
  await Promise.all(
    [...byLevel.keys()].map(async (lv) => {
      const level = await loadLevel(lv);
      for (const ex of level?.exercises ?? []) found.set(ex.id, ex);
    }),
  );
  // Ordre demandé conservé ; un identifiant disparu du contenu est simplement ignoré.
  return ids.map((id) => found.get(id)).filter((e): e is Exercise => !!e);
}

/** Identifiants de tous les exercices des niveaux construits et débloqués (pour le défi du jour). */
export async function unlockedExerciseIds(isUnlocked: (levelId: string) => boolean): Promise<string[]> {
  const ids: string[] = [];
  for (const lv of [...BUILT_LEVELS].sort()) {
    if (!isUnlocked(lv)) continue;
    const level = await loadLevel(lv);
    for (const ex of level?.exercises ?? []) ids.push(ex.id);
  }
  return ids;
}
