// Lisibilité : choisit un texte noir ou blanc selon la couleur de fond (rapport de contraste WCAG).
const DARK = '#1a1a1a';
const LIGHT = '#ffffff';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** Couleur assombrie et presque grise d'un monde verrouillé (toujours lisible avec un texte blanc). */
export function lockedColor(hex: string): string {
  const mix = [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.3 + 0x4a * 0.7));
  return '#' + mix.map((c) => c.toString(16).padStart(2, '0')).join('');
}

/** Blanc s'il est assez lisible (4,5:1), sinon noir. */
export const inkOn = (bg: string): string => (contrast(bg, LIGHT) >= 4.5 ? LIGHT : DARK);
