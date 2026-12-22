// Rappel quotidien : sans serveur, une appli web ne peut pas envoyer de notification sur iPhone.
// On fabrique donc un événement de calendrier répété chaque jour ; c'est le Calendrier de l'iPhone qui prévient.
import type { Save } from './types';
import { displayedStreak } from './streak';
import { localDay } from './dates';

const pad = (n: number) => String(n).padStart(2, '0');

/** Fichier .ics : événement quotidien de 10 minutes, avec alarme, à l'heure locale du téléphone. */
export function buildIcs(time: string, now: Date = new Date()): string {
  const [h, m] = time.split(':').map(Number);
  const first = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
  if (first <= now) first.setDate(first.getDate() + 1);
  const start = `${first.getFullYear()}${pad(first.getMonth() + 1)}${pad(first.getDate())}T${pad(h)}${pad(m)}00`;
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tora IA//Rappel//FR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:rappel-${stamp}@tora-ia.invalid`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${start}`,
    'DURATION:PT10M',
    'RRULE:FREQ=DAILY',
    'SUMMARY:Entraînement Tora IA',
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Entraînement Tora IA',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

/** Série à protéger ce soir : renvoie sa longueur si l'heure du rappel est passée sans activité aujourd'hui, sinon 0. */
export function streakAtRisk(save: Save, now: Date = new Date()): number {
  const today = localDay(now);
  if (save.player.streak.lastActiveDay === today) return 0;
  if (`${pad(now.getHours())}:${pad(now.getMinutes())}` < save.settings.reminderTime) return 0;
  return displayedStreak(save, today);
}
