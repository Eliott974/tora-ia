// Typographie française : espaces insécables, pour qu'un « ou un ? ne se retrouve jamais seul en bout de ligne.
// Purement visuel : à appliquer à l'affichage, jamais au contenu enregistré ni aux extraits de code.
const NBSP = '\u00a0';

export function typo(text: string): string {
  return text
    .replace(/« /g, `«${NBSP}`)
    .replace(/ (?=[»:;?!%€])/g, NBSP)
    .replace(/(\d) (?=\d{3}(?!\d))/g, `$1${NBSP}`);
}

/** « 1 jour », « 2 jours » : le pluriel français commence à 2. */
export function plural(n: number, one: string, many: string): string {
  return Math.abs(n) >= 2 ? many : one;
}
