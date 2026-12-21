// Coffres de récompense : toujours un cosmétique nouveau (pas de doublon), sinon des XP.
import type { Save } from './types';
import type { Rng } from './random';

export const COSMETICS: { id: string; kind: 'fur' | 'accessory'; label: string }[] = [
  { id: 'fur-blanc', kind: 'fur', label: 'Pelage de tigre blanc' },
  { id: 'fur-dore', kind: 'fur', label: 'Pelage doré' },
  { id: 'fur-nuit', kind: 'fur', label: 'Pelage bleu nuit' },
  { id: 'fur-sakura', kind: 'fur', label: 'Pelage sakura' },
  { id: 'acc-noeud', kind: 'accessory', label: 'Nœud papillon' },
  { id: 'acc-echarpe', kind: 'accessory', label: 'Écharpe' },
  { id: 'acc-lunettes-soleil', kind: 'accessory', label: 'Lunettes de soleil' },
  { id: 'acc-couronne', kind: 'accessory', label: 'Couronne' },
  { id: 'acc-casque-audio', kind: 'accessory', label: 'Casque audio' },
  { id: 'acc-fleur', kind: 'accessory', label: 'Fleur de cerisier' },
];

export const CHEST_XP_FALLBACK = 50;

export type ChestReward = { kind: 'cosmetic'; id: string; label: string } | { kind: 'xp'; amount: number };

export function openChest(save: Save, rng: Rng = Math.random): { save: Save; reward: ChestReward } | null {
  if (save.chests <= 0) return null;
  const base: Save = { ...save, chests: save.chests - 1, stats: { ...save.stats, chestsOpened: save.stats.chestsOpened + 1 } };
  const locked = COSMETICS.filter((c) => !save.cosmetics.owned.includes(c.id));
  if (!locked.length) {
    return { save: { ...base, player: { ...base.player, xp: base.player.xp + CHEST_XP_FALLBACK } }, reward: { kind: 'xp', amount: CHEST_XP_FALLBACK } };
  }
  const pick = locked[Math.floor(rng() * locked.length)];
  return {
    save: { ...base, cosmetics: { ...base.cosmetics, owned: [...base.cosmetics.owned, pick.id] } },
    reward: { kind: 'cosmetic', id: pick.id, label: pick.label },
  };
}

export function equip(save: Save, id: string | null, kind: 'fur' | 'accessory'): Save {
  if (id !== null && !save.cosmetics.owned.includes(id)) return save;
  if (kind === 'fur') return { ...save, cosmetics: { ...save.cosmetics, equipped: { ...save.cosmetics.equipped, fur: id ?? 'fur-orange' } } };
  return { ...save, cosmetics: { ...save.cosmetics, equipped: { ...save.cosmetics.equipped, accessory: id } } };
}
