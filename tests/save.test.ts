import { describe, it, expect } from 'vitest';
import { buildExport, defaultSave, parseExport, sanitizeSave, migrate, SAVE_VERSION, MIGRATIONS } from '../src/lib/save';

describe('sauvegarde', () => {
  it('une sauvegarde par défaut est stable après nettoyage', () => {
    const d = defaultSave(new Date('2026-01-01T10:00:00Z'));
    expect(sanitizeSave(d)).toEqual(d);
  });

  it("export puis import redonne exactement la même progression", () => {
    const s = defaultSave(new Date('2026-01-01T10:00:00Z'));
    s.player.xp = 1234;
    s.player.streak = { current: 4, best: 9, lastActiveDay: '2026-02-03' };
    s.levels['m01-n01'] = { completed: true, bestScore: 0.91, perfect: false, attempts: 2, lastPlayed: '2026-02-03' };
    s.answers['m01-n01-e04'] = { seen: 3, correct: 1, wrong: 2, box: 1, dueDay: '2026-02-04' };
    s.badges['serie-3'] = '2026-02-03T08:00:00.000Z';
    s.settings.theme = 'sombre';
    s.lastExportAt = '2026-02-03T08:00:00.000Z';
    expect(parseExport(buildExport(s))).toEqual(s);
  });

  it('refuse un fichier qui n\'est pas du JSON', () => {
    expect(() => parseExport('pas du json')).toThrow(/JSON invalide/);
  });

  it('refuse un JSON qui ne vient pas de Tora IA', () => {
    expect(() => parseExport(JSON.stringify({ hello: 'world' }))).toThrow(/pas une sauvegarde/);
    expect(() => parseExport(JSON.stringify({ app: 'autre', save: {} }))).toThrow(/pas une sauvegarde/);
  });

  it("refuse une sauvegarde d'une version future", () => {
    const s = { ...defaultSave(), version: SAVE_VERSION + 1 };
    expect(() => sanitizeSave(s)).toThrow(/plus récente/);
  });

  it('refuse un format sans version', () => {
    expect(() => sanitizeSave({ player: {} })).toThrow(/inconnu/);
  });

  it('borne les valeurs aberrantes et ignore les types invalides', () => {
    const s: any = defaultSave();
    s.player.xp = -50;
    s.player.freezes = 99;
    s.settings.dailyGoalMin = 42;
    s.settings.theme = '<script>';
    s.levels['m01-n01'] = { completed: 'oui', bestScore: 7, attempts: 'x' };
    s.answers['m01-n01-e01'] = { box: 99, dueDay: 'demain' };
    const out = sanitizeSave(s);
    expect(out.player.xp).toBe(0);
    expect(out.player.freezes).toBe(2);
    expect(out.settings.dailyGoalMin).toBe(10);
    expect(out.settings.theme).toBe('auto');
    expect(out.levels['m01-n01']).toEqual({ completed: false, bestScore: 1, perfect: false, attempts: 0, lastPlayed: '1970-01-01' });
    expect(out.answers['m01-n01-e01'].box).toBe(6);
    expect(out.answers['m01-n01-e01'].dueDay).toBeNull();
  });

  it('ignore les clés inattendues ou dangereuses (__proto__, ids invalides)', () => {
    const raw = JSON.parse(
      `{"app":"tora-ia","save":{"version":1,"levels":{"__proto__":{"completed":true},"m99-n01":{"completed":true},"m01-n02":{"completed":true}},"answers":{"constructor":{"seen":1}},"badges":{"__proto__":"x","OK BADGE":"x"}}}`,
    );
    const out = parseExport(JSON.stringify(raw));
    expect(Object.keys(out.levels)).toEqual(['m01-n02']);
    expect(Object.keys(out.answers)).toEqual([]);
    expect(Object.keys(out.badges)).toEqual([]);
    expect(({} as any).completed).toBeUndefined();
  });

  it("n'équipe pas un cosmétique non possédé", () => {
    const s: any = defaultSave();
    s.cosmetics = { owned: ['fur-dore'], equipped: { fur: 'fur-nuit', accessory: 'acc-couronne' } };
    const out = sanitizeSave(s);
    expect(out.cosmetics.owned).toEqual(['fur-orange', 'fur-dore']);
    expect(out.cosmetics.equipped).toEqual({ fur: 'fur-orange', accessory: null });
  });

  it('le record de série ne peut pas être inférieur à la série en cours', () => {
    const s: any = defaultSave();
    s.player.streak = { current: 10, best: 3, lastActiveDay: null };
    expect(sanitizeSave(s).player.streak.best).toBe(10);
  });

  it('applique les migrations dans l\'ordre jusqu\'à la version courante', () => {
    const out = migrate({ version: 1, x: 1, player: { xp: 1000 } });
    expect(out).toMatchObject({ version: SAVE_VERSION, x: 1, player: { xp: 1000, freezeMilestones: 2 } });
    expect(Object.keys(MIGRATIONS).map(Number).sort()).toEqual(Array.from({ length: SAVE_VERSION - 1 }, (_, i) => i + 1));
  });

  it('refuse un fichier trop volumineux', () => {
    expect(() => parseExport('x'.repeat(5_000_001))).toThrow(/volumineux/);
  });
});
