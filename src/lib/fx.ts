// Sons et vibrations. Les sons sont fabriqués en direct (Web Audio) : aucun fichier, aucun téléchargement.
// Tout est facultatif : si le navigateur refuse, l'appli continue en silence.
import { getSave } from './store';

export type Fx = 'ok' | 'ko' | 'combo' | 'win' | 'end' | 'chest' | 'page';

/** [fréquence en Hz, début en s, durée en s, volume] */
type Note = readonly [number, number, number, number];
export const SOUNDS: Record<Fx, { wave: OscillatorType; notes: readonly Note[] }> = {
  ok: { wave: 'triangle', notes: [[659, 0, 0.12, 0.2], [988, 0.09, 0.2, 0.2]] },
  ko: { wave: 'sine', notes: [[294, 0, 0.16, 0.16], [233, 0.12, 0.24, 0.16]] },
  combo: { wave: 'triangle', notes: [[659, 0, 0.1, 0.18], [831, 0.07, 0.1, 0.18], [988, 0.14, 0.1, 0.18], [1319, 0.21, 0.26, 0.2]] },
  win: { wave: 'triangle', notes: [[523, 0, 0.16, 0.18], [659, 0.12, 0.16, 0.18], [784, 0.24, 0.16, 0.18], [1047, 0.36, 0.5, 0.22]] },
  end: { wave: 'triangle', notes: [[523, 0, 0.16, 0.16], [784, 0.14, 0.36, 0.18]] },
  chest: { wave: 'sine', notes: [[784, 0, 0.1, 0.16], [988, 0.08, 0.1, 0.16], [1175, 0.16, 0.1, 0.16], [1568, 0.24, 0.45, 0.18]] },
  page: { wave: 'sine', notes: [[520, 0, 0.04, 0.05]] },
};
const VIBRATIONS: Record<Fx, number | number[] | null> = {
  ok: 20, ko: [30, 50, 30], combo: [15, 40, 15, 40, 30], win: [20, 60, 20, 60, 60], end: 30, chest: [20, 40, 40], page: null,
};

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext;
      if (!AC) return null;
      ctx = new AC();
      // Sur iPhone : respecte le bouton silencieux et ne coupe pas la musique en cours.
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (session) session.type = 'ambient';
    }
    return ctx;
  } catch {
    return null;
  }
}

function sound(fx: Fx): void {
  const c = audio();
  if (!c) return;
  if (c.state !== 'running') {
    // Audio en pause (premier son, appel téléphonique) : on joue seulement si la reprise est rapide,
    // sinon des sons en attente partiraient tous ensemble.
    const asked = Date.now();
    if (fx !== 'page') void c.resume().then(() => Date.now() - asked < 300 && notes(c, fx)).catch(() => {});
    return;
  }
  notes(c, fx);
}

function notes(c: AudioContext, fx: Fx): void {
  const { wave, notes: list } = SOUNDS[fx];
  const t0 = c.currentTime + 0.01;
  for (const [freq, at, dur, vol] of list) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = wave;
    osc.frequency.value = freq;
    // Montée et descente douces : sans cela, on entend un « clic ».
    gain.gain.setValueAtTime(0, t0 + at);
    gain.gain.linearRampToValueAtTime(vol, t0 + at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0 + at);
    osc.stop(t0 + at + dur + 0.02);
  }
}

/** iPhone n'a pas de vibration pour le web : basculer un interrupteur natif caché en déclenche une, selon la version d'iOS. */
function iosTick(): void {
  const label = document.createElement('label');
  label.setAttribute('aria-hidden', 'true');
  label.style.display = 'none';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.appendChild(input);
  document.head.appendChild(label);
  label.click();
  label.remove();
}

function haptic(fx: Fx): void {
  const v = VIBRATIONS[fx];
  if (v === null) return;
  if (typeof navigator.vibrate === 'function') navigator.vibrate(v);
  else iosTick();
}

export function playFx(fx: Fx): void {
  const { sound: s, haptics: h } = getSave().settings;
  try {
    if (s) sound(fx);
    if (h) haptic(fx);
  } catch {
    /* jamais bloquant */
  }
}
