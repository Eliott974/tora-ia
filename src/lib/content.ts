// Chargement du contenu. Chaque niveau est un petit fichier chargé à la demande ;
// le service worker les met tous en cache à l'installation, donc tout marche hors ligne.
import type { Level, WorldMeta } from './types';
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
