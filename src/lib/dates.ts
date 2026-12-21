// Dates en jours calendaires locaux ("AAAA-MM-JJ"). On ne manipule jamais d'heures pour les séries
// et les révisions : cela évite les pièges des fuseaux horaires et du changement d'heure.

export function localDay(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function toUtcNoon(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d, 12);
}

export function addDays(day: string, n: number): string {
  const t = new Date(toUtcNoon(day) + n * 86_400_000);
  const p = (x: number) => String(x).padStart(2, '0');
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())}`;
}

/** Nombre de jours de `a` à `b` (positif si b est après a). */
export function diffDays(a: string, b: string): number {
  return Math.round((toUtcNoon(b) - toUtcNoon(a)) / 86_400_000);
}
