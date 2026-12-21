import { describe, it, expect } from 'vitest';
import { defaultSave, sanitizeSave, SAVE_VERSION } from '../src/lib/save';
import { displayedStreak, freezesNeeded, recordActivity, grantFreezes } from '../src/lib/streak';
import { BADGES, unlockBadges, longestGoalRun } from '../src/lib/badges';
import { openChest, equip, COSMETICS, CHEST_XP_FALLBACK } from '../src/lib/chests';
import { pickChallenge } from '../src/lib/daily';
import { activityCalendar, accuracyByWorld, weakestExercises } from '../src/lib/stats';
import { seededRng } from '../src/lib/random';
import type { Save } from '../src/lib/types';

const withStreak = (current: number, last: string | null, freezes = 0): Save => {
  const s = defaultSave();
  s.player.streak = { current, best: current, lastActiveDay: last };
  s.player.freezes = freezes;
  return s;
};

describe('série quotidienne', () => {
  it('premier jour : série de 1', () => {
    expect(recordActivity(defaultSave(), '2026-03-10').save.player.streak).toEqual({ current: 1, best: 1, lastActiveDay: '2026-03-10' });
  });
  it('jour suivant : +1', () => {
    expect(recordActivity(withStreak(4, '2026-03-09'), '2026-03-10').save.player.streak.current).toBe(5);
  });
  it('même jour : inchangé', () => {
    const r = recordActivity(withStreak(4, '2026-03-10'), '2026-03-10');
    expect(r.extended).toBe(false);
    expect(r.save.player.streak.current).toBe(4);
  });
  it('dernière activité « dans le futur » (horloge corrigée) : date ramenée, série intacte, puis reprise normale', () => {
    const r = recordActivity(withStreak(4, '2026-03-20'), '2026-03-08');
    expect(r.save.player.streak).toEqual({ current: 4, best: 4, lastActiveDay: '2026-03-08' });
    expect(recordActivity(r.save, '2026-03-09').save.player.streak.current).toBe(5);
  });
  it('un jour manqué avec un gel : le gel est consommé, la série continue', () => {
    const r = recordActivity(withStreak(4, '2026-03-08', 1), '2026-03-10');
    expect(r.freezesUsed).toBe(1);
    expect(r.save.player.freezes).toBe(0);
    expect(r.save.player.streak.current).toBe(5);
    expect(r.save.stats.freezesUsed).toBe(1);
  });
  it('deux jours manqués avec un seul gel : la série repart à 1, le record reste', () => {
    const s = withStreak(9, '2026-03-07', 1);
    s.player.streak.best = 12;
    const r = recordActivity(s, '2026-03-10');
    expect(r.broken).toBe(true);
    expect(r.save.player.streak).toEqual({ current: 1, best: 12, lastActiveDay: '2026-03-10' });
    expect(r.save.player.freezes).toBe(1); // gel non gaspillé
  });
  it('série affichée avant activité', () => {
    expect(displayedStreak(withStreak(4, '2026-03-09'), '2026-03-10')).toBe(4);
    expect(displayedStreak(withStreak(4, '2026-03-07'), '2026-03-10')).toBe(0);
    expect(displayedStreak(withStreak(4, '2026-03-07', 2), '2026-03-10')).toBe(4);
    expect(freezesNeeded(withStreak(4, '2026-03-07', 2), '2026-03-10')).toBe(2);
    expect(displayedStreak(defaultSave(), '2026-03-10')).toBe(0);
  });
});

describe('gels gagnés avec les XP', () => {
  it('un gel par palier de 500 XP, 2 au maximum, jamais rétroactif deux fois', () => {
    let s = defaultSave();
    s.player.xp = 499;
    expect(grantFreezes(s).granted).toBe(0);
    s.player.xp = 1600;
    let g = grantFreezes(s);
    expect(g.granted).toBe(2);
    expect(g.save.player.freezes).toBe(2);
    expect(g.save.player.freezeMilestones).toBe(3);
    s = g.save;
    s.player.freezes = 0;
    g = grantFreezes(s);
    expect(g.granted).toBe(0); // paliers déjà comptés
    s.player.xp = 2000;
    expect(grantFreezes(s).save.player.freezes).toBe(1);
  });
});

describe('badges', () => {
  it('au moins 40 badges, identifiants uniques et titres renseignés', () => {
    expect(BADGES.length).toBeGreaterThanOrEqual(40);
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
    for (const b of BADGES) {
      expect(b.title.length).toBeGreaterThan(2);
      expect(b.description.length).toBeGreaterThan(10);
    }
  });
  it('une sauvegarde vierge ne débloque aucun badge', () => {
    expect(unlockBadges(defaultSave(), new Date()).unlocked).toEqual([]);
  });
  it("un badge n'est débloqué qu'une fois", () => {
    const s = withStreak(7, '2026-03-10');
    const first = unlockBadges(s, new Date('2026-03-10T10:00:00Z'));
    expect(first.unlocked.map((b) => b.id)).toEqual(['serie-3', 'serie-7']);
    expect(unlockBadges(first.save, new Date()).unlocked).toEqual([]);
  });
  it('plus longue suite de jours avec objectif atteint', () => {
    expect(longestGoalRun(['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-05'])).toBe(3);
    expect(longestGoalRun(['2026-02-27', '2026-02-28', '2026-03-01'])).toBe(3);
    expect(longestGoalRun([])).toBe(0);
  });
});

describe('coffres et garde-robe', () => {
  it('chaque coffre donne un cosmétique nouveau, jamais un doublon', () => {
    let s = defaultSave();
    s.chests = COSMETICS.length + 1;
    const got = new Set<string>();
    const rng = seededRng('coffres');
    for (let i = 0; i < COSMETICS.length; i++) {
      const r = openChest(s, rng)!;
      expect(r.reward.kind).toBe('cosmetic');
      const id = (r.reward as { id: string }).id;
      expect(got.has(id)).toBe(false);
      got.add(id);
      s = r.save;
    }
    const last = openChest(s, rng)!;
    expect(last.reward).toEqual({ kind: 'xp', amount: CHEST_XP_FALLBACK });
    expect(last.save.chests).toBe(0);
    expect(last.save.stats.chestsOpened).toBe(COSMETICS.length + 1);
    expect(openChest(last.save)).toBeNull();
  });
  it("on ne peut équiper que ce qu'on possède", () => {
    const s = defaultSave();
    expect(equip(s, 'acc-couronne', 'accessory').cosmetics.equipped.accessory).toBeNull();
    s.cosmetics.owned.push('acc-couronne');
    expect(equip(s, 'acc-couronne', 'accessory').cosmetics.equipped.accessory).toBe('acc-couronne');
    expect(equip(s, null, 'fur').cosmetics.equipped.fur).toBe('fur-orange');
  });
});

describe('défi du jour', () => {
  const pool = Array.from({ length: 30 }, (_, i) => `m01-n01-e${String((i % 15) + 1).padStart(2, '0')}`.replace('n01', i < 15 ? 'n01' : 'n02'));
  it('5 questions distinctes, identiques toute la journée, différentes le lendemain', () => {
    const a = pickChallenge(pool, '2026-03-10');
    expect(a).toHaveLength(5);
    expect(new Set(a).size).toBe(5);
    expect(pickChallenge([...pool].reverse(), '2026-03-10')).toEqual(a);
    expect(pickChallenge(pool, '2026-03-11')).not.toEqual(a);
  });
  it('moins de 5 questions disponibles : tout le contenu', () => {
    expect(pickChallenge(['m01-n01-e01', 'm01-n01-e02'], '2026-03-10')).toHaveLength(2);
  });
});

describe('statistiques', () => {
  it('précision par monde, points faibles, calendrier', () => {
    const s = defaultSave();
    s.answers['m01-n01-e01'] = { seen: 4, correct: 1, wrong: 3, box: 1, dueDay: '2026-03-11' };
    s.answers['m02-n01-e01'] = { seen: 2, correct: 2, wrong: 0, box: 0, dueDay: null };
    s.answers['m01-n01-e02'] = { seen: 2, correct: 1, wrong: 1, box: 1, dueDay: '2026-03-11' };
    const acc = accuracyByWorld(s);
    expect(acc[0]).toEqual({ world: 1, correct: 2, seen: 6 });
    expect(acc[1]).toEqual({ world: 2, correct: 2, seen: 2 });
    expect(weakestExercises(s).map((w) => w.id)).toEqual(['m01-n01-e01', 'm01-n01-e02']);
    s.player.activeSecondsByDay['2026-03-10'] = 600;
    s.stats.goalMetDays = ['2026-03-10'];
    const cal = activityCalendar(s, '2026-03-10', 2);
    expect(cal).toHaveLength(14);
    expect(cal[13]).toEqual({ day: '2026-03-10', minutes: 10, goal: true });
  });
});

describe('migration du format de sauvegarde', () => {
  it('une sauvegarde v1 passe en v2 sans rien perdre, sans gels rétroactifs', () => {
    const v1 = {
      version: 1, createdAt: '2026-01-01T00:00:00.000Z',
      settings: { dailyGoalMin: 15, theme: 'sombre', textScale: 2, sound: false, haptics: true, reminderTime: '08:30', reducedMotion: false },
      player: { xp: 1234, freezes: 1, streak: { current: 3, best: 8, lastActiveDay: '2026-02-01' }, activeSecondsByDay: { '2026-02-01': 300 } },
      levels: { 'm01-n01': { completed: true, bestScore: 0.9, perfect: false, attempts: 1, lastPlayed: '2026-02-01' } },
      answers: { 'm01-n01-e03': { seen: 1, correct: 0, wrong: 1, box: 1, dueDay: '2026-02-02' } },
      badges: {}, cosmetics: { owned: ['fur-orange'], equipped: { fur: 'fur-orange', accessory: null } }, chests: 2, lastExportAt: null,
    };
    const s = sanitizeSave(v1);
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.player).toMatchObject({ xp: 1234, freezes: 1, freezeMilestones: 2, streak: { current: 3, best: 8, lastActiveDay: '2026-02-01' } });
    expect(s.levels['m01-n01'].completed).toBe(true);
    expect(s.answers['m01-n01-e03'].box).toBe(1);
    expect(s.settings).toMatchObject({ dailyGoalMin: 15, theme: 'sombre', textScale: 2, sound: false, reminderTime: '08:30' });
    expect(s.chests).toBe(2);
    expect(s.stats.bestCombo).toBe(0);
    expect(grantFreezes(s).granted).toBe(0);
  });
  it('les statistiques aberrantes sont nettoyées', () => {
    const s: any = defaultSave();
    s.stats = { bestCombo: -4, typesCorrect: { qcm: 3, hack: 9 }, dailyChallenges: { '2026-03-10': 99, nimp: 1 }, goalMetDays: ['2026-03-10', 'x', '2026-03-10'] };
    const out = sanitizeSave(s);
    expect(out.stats.bestCombo).toBe(0);
    expect(out.stats.typesCorrect).toEqual({ qcm: 3 });
    expect(out.stats.dailyChallenges).toEqual({ '2026-03-10': 5 });
    expect(out.stats.goalMetDays).toEqual(['2026-03-10']);
  });
});

import { derangeAgainst } from '../src/screens/exercises/MoreTypes';
import { removeOrphans } from '../src/screens/ReviewScreen';
import { buildExport, parseExport } from '../src/lib/save';

describe('relier : les définitions ne sont jamais en face de leur terme', () => {
  it('sur de nombreux tirages, avec 2 à 6 paires', () => {
    const rng = seededRng('relier');
    for (let n = 2; n <= 6; n++) {
      const items = Array.from({ length: n }, (_, i) => ({ id: String(i) }));
      for (let k = 0; k < 300; k++) {
        const ref = [...items].sort(() => rng() - 0.5);
        const out = derangeAgainst(items, ref, rng);
        expect(out.map((x) => x.id).sort()).toEqual(items.map((x) => x.id).sort());
        out.forEach((x, i) => expect(x.id).not.toBe(ref[i].id));
      }
    }
  });
});

describe('révisions orphelines', () => {
  it('les questions disparues du contenu sont retirées', () => {
    const s = defaultSave();
    s.answers['m01-n01-e01'] = { seen: 1, correct: 0, wrong: 1, box: 1, dueDay: '2026-03-01' };
    s.answers['m01-n01-e02'] = { seen: 1, correct: 0, wrong: 1, box: 1, dueDay: '2026-03-01' };
    expect(Object.keys(removeOrphans(s, ['m01-n01-e02']).answers)).toEqual(['m01-n01-e01']);
  });
});

describe('export / import des données v2', () => {
  it('statistiques, gels, cosmétiques et coffres survivent à un aller-retour', () => {
    const s = defaultSave(new Date('2026-01-01T00:00:00Z'));
    s.player.xp = 1600;
    s.player.freezes = 2;
    s.player.freezeMilestones = 3;
    s.stats = { ...s.stats, bestCombo: 12, reviewsCorrect: 40, dailyChallenges: { '2026-03-10': 4 }, typesCorrect: { qcm: 9, relier: 1 },
      fastPerfect: true, earlyBird: true, comebacks: 1, freezesUsed: 2, chestsOpened: 3, bossComeback: true, goalMetDays: ['2026-03-09', '2026-03-10'] };
    s.cosmetics = { owned: ['fur-orange', 'fur-nuit', 'acc-couronne'], equipped: { fur: 'fur-nuit', accessory: 'acc-couronne' } };
    s.chests = 4;
    expect(parseExport(buildExport(s))).toEqual(s);
  });
});
