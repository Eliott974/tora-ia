import { describe, expect, it } from 'vitest';
import { buildIcs, streakAtRisk } from '../src/lib/reminder';
import { SOUNDS } from '../src/lib/fx';
import { pageCountFor } from '../src/components/Pager';
import { defaultSave } from '../src/lib/save';

describe('rappel de calendrier', () => {
  it("démarre aujourd'hui si l'heure n'est pas passée, demain sinon", () => {
    expect(buildIcs('19:00', new Date(2026, 11, 31, 10, 0))).toContain('DTSTART:20261231T190000\r\n');
    expect(buildIcs('19:00', new Date(2026, 11, 31, 19, 0))).toContain('DTSTART:20270101T190000\r\n');
  });
  it('se répète chaque jour, avec une alarme, dans un fichier bien formé', () => {
    const ics = buildIcs('07:05', new Date(2026, 0, 2, 12));
    expect(ics).toContain('RRULE:FREQ=DAILY');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics).toContain('T070500');
    const lines = ics.split('\r\n');
    expect(lines.every((l) => new TextEncoder().encode(l).length <= 75 && !l.includes('\n'))).toBe(true);
    for (const b of ['VCALENDAR', 'VEVENT', 'VALARM']) expect(lines.filter((l) => l.endsWith(`:${b}`))).toHaveLength(2);
  });
});

describe('série à protéger', () => {
  const save = (last: string | null) => {
    const s = defaultSave();
    s.player.streak = { current: 4, best: 4, lastActiveDay: last };
    return s;
  };
  it("prévient seulement après l'heure du rappel, sans activité du jour, et si la série existe encore", () => {
    expect(streakAtRisk(save('2026-03-09'), new Date(2026, 2, 10, 19, 30))).toBe(4);
    expect(streakAtRisk(save('2026-03-09'), new Date(2026, 2, 10, 18, 59))).toBe(0);
    expect(streakAtRisk(save('2026-03-10'), new Date(2026, 2, 10, 22, 0))).toBe(0);
    expect(streakAtRisk(save('2026-03-01'), new Date(2026, 2, 10, 22, 0))).toBe(0);
    expect(streakAtRisk(save(null), new Date(2026, 2, 10, 22, 0))).toBe(0);
  });
});

describe('sons', () => {
  it('restent courts et peu forts', () => {
    for (const { notes } of Object.values(SOUNDS)) for (const [, at, dur, vol] of notes) {
      expect(at + dur).toBeLessThan(1);
      expect(vol).toBeLessThanOrEqual(0.25);
    }
  });
});

describe('nombre de pages', () => {
  it('compte les colonnes, avec leur espacement', () => {
    expect(pageCountFor(370, 370)).toBe(1);
    expect(pageCountFor(370 * 3 + 32 * 2, 370)).toBe(3);
    expect(pageCountFor(0, 0)).toBe(1);
  });
});
