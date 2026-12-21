// Mélange et tirages. Le générateur est injectable pour rendre les tests reproductibles.
export type Rng = () => number;

/** Mélange de Fisher-Yates (renvoie une copie). */
export function shuffle<T>(arr: readonly T[], rng: Rng = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Mélange qui évite de renvoyer l'ordre d'origine (utile pour « remettre dans l'ordre »). */
export function shuffleNotIdentity<T>(arr: readonly T[], rng: Rng = Math.random): T[] {
  if (arr.length < 2) return arr.slice();
  for (let tries = 0; tries < 20; tries++) {
    const s = shuffle(arr, rng);
    if (s.some((x, i) => x !== arr[i])) return s;
  }
  return [...arr.slice(1), arr[0]];
}

/** Générateur pseudo-aléatoire déterministe (mulberry32) à partir d'une graine texte. */
export function seededRng(seed: string): Rng {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
