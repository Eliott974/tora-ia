// Navigation par « hash » (#/niveau/m01-n01) : fonctionne sans serveur, y compris sous un sous-dossier.
export type Route = { name: 'map' } | { name: 'level'; id: string } | { name: 'profile' } | { name: 'settings' } | { name: 'gallery' }
  | { name: 'review' } | { name: 'challenge' } | { name: 'badges' } | { name: 'wardrobe' } | { name: 'mesure' };

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#\/?/, '');
  const m = /^niveau\/(m\d{2}-n\d{2})$/.exec(h);
  if (m) return { name: 'level', id: m[1] };
  if (h === 'profil') return { name: 'profile' };
  if (h === 'reglages') return { name: 'settings' };
  if (h === 'revisions') return { name: 'review' };
  if (h === 'defi') return { name: 'challenge' };
  if (h === 'badges') return { name: 'badges' };
  if (h === 'garde-robe') return { name: 'wardrobe' };
  if (h === 'galerie' && import.meta.env?.DEV) return { name: 'gallery' };
  if (h === 'mesure' && import.meta.env?.DEV) return { name: 'mesure' };
  return { name: 'map' };
}

export function go(path: string): void {
  window.location.hash = path;
}

