import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { kvGet, kvSet, kvDel } from '../src/lib/db';
import { loadSave, update, flush, getSave, replaceSave } from '../src/lib/store';
import { defaultSave } from '../src/lib/save';

describe('stockage IndexedDB', () => {
  it('écrit, relit et supprime une valeur', async () => {
    await kvSet('k', { a: 1 });
    expect(await kvGet('k')).toEqual({ a: 1 });
    await kvDel('k');
    expect(await kvGet('k')).toBeUndefined();
  });

  it('la progression survit à un rechargement', async () => {
    await replaceSave(defaultSave());
    update((s) => ({ ...s, player: { ...s.player, xp: 77 } }));
    await flush();
    await loadSave();
    expect(getSave().player.xp).toBe(77);
  });

  it('une sauvegarde corrompue en base est nettoyée au chargement', async () => {
    await kvSet('save', { version: 1, player: { xp: 'beaucoup' } });
    await loadSave();
    expect(getSave().player.xp).toBe(0);
  });
});
