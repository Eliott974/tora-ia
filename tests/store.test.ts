import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as db from '../src/lib/db';
import { kvGet, kvSet } from '../src/lib/db';
import { loadSave, update, flush, getSave, replaceSave, isWriteBlocked, getStorageError, _resetStoreForTests } from '../src/lib/store';
import { defaultSave, SAVE_VERSION } from '../src/lib/save';

const real = defaultSave();
real.player.xp = 4321;

beforeEach(async () => {
  vi.restoreAllMocks();
  _resetStoreForTests();
  await kvSet('save', real);
});

describe('le stockage ne détruit jamais une progression existante', () => {
  it("rien n'est écrit avant la fin du chargement", async () => {
    _resetStoreForTests();
    update((s) => ({ ...s, player: { ...s.player, xp: 1 } }));
    expect(await flush()).toBe(false);
    expect((await kvGet<any>('save')).player.xp).toBe(4321);
  });

  it('si la lecture échoue, la sauvegarde vierge affichée ne remplace pas la vraie', async () => {
    const spy = vi.spyOn(db, 'kvGet').mockRejectedValueOnce(new Error('Connection to Indexed Database server lost'));
    await loadSave();
    expect(spy).toHaveBeenCalled();
    expect(isWriteBlocked()).toBe(true);
    expect(getStorageError()).toMatch(/pas perdue/);
    update((s) => ({ ...s, player: { ...s.player, xp: 10 } }));
    expect(await flush()).toBe(false);
    expect((await kvGet<any>('save')).player.xp).toBe(4321);
  });

  it("une sauvegarde d'une version plus récente est conservée et copiée à part", async () => {
    await kvSet('save', { ...real, version: SAVE_VERSION + 1 });
    await loadSave();
    expect(isWriteBlocked()).toBe(true);
    update((s) => s);
    await flush();
    expect((await kvGet<any>('save')).version).toBe(SAVE_VERSION + 1);
  });

  it('une progression valide se charge et les écritures reprennent', async () => {
    await loadSave();
    expect(getSave().player.xp).toBe(4321);
    update((s) => ({ ...s, player: { ...s.player, xp: 5000 } }));
    expect(await flush()).toBe(true);
    expect((await kvGet<any>('save')).player.xp).toBe(5000);
  });

  it("un import volontaire lève le blocage d'écriture", async () => {
    vi.spyOn(db, 'kvGet').mockRejectedValueOnce(new Error('panne'));
    await loadSave();
    expect(isWriteBlocked()).toBe(true);
    const imported = defaultSave();
    imported.player.xp = 99;
    await replaceSave(imported);
    expect(isWriteBlocked()).toBe(false);
    expect((await kvGet<any>('save')).player.xp).toBe(99);
  });

  it("replaceSave signale un échec d'écriture", async () => {
    await loadSave();
    vi.spyOn(db, 'kvSet').mockRejectedValue(new Error('disque plein'));
    await expect(replaceSave(defaultSave())).rejects.toThrow(/disque plein/);
  });
});
