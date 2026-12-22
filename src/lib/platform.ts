// Intégrations avec le navigateur : stockage persistant, service worker, mode installé.
import { flush } from './store';

export async function requestPersistence(): Promise<'persistant' | 'non-persistant' | 'inconnu'> {
  try {
    if (!navigator.storage?.persist) return 'inconnu';
    if (await navigator.storage.persisted()) return 'persistant';
    return (await navigator.storage.persist()) ? 'persistant' : 'non-persistant';
  } catch {
    return 'inconnu';
  }
}

export function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isIos(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function prefersReducedMotion(): boolean {
  return document.documentElement.dataset.motion === 'reduced' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Propose un fichier : feuille de partage sur iPhone, téléchargement ailleurs. Lève AbortError si l'utilisateur annule. */
export async function shareFile(file: File): Promise<void> {
  if (navigator.canShare?.({ files: [file] })) {
    // Pas de `title` : iOS l'enregistrerait comme un second fichier (« text.txt ») à côté.
    await navigator.share({ files: [file] });
    return;
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

type UpdateListener = (apply: () => Promise<void>) => void;

/** Enregistre le service worker et prévient quand une nouvelle version est prête. */
export function registerServiceWorker(onUpdate: UpdateListener): void {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  let reloading = false;
  // On ne recharge que si l'utilisateur a demandé la mise à jour. Au tout premier lancement,
  // l'activation du service worker change aussi le « contrôleur » : il ne faut pas recharger.
  let userRequestedUpdate = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading || !userRequestedUpdate) return;
    reloading = true;
    window.location.reload();
  });
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      const offer = (w: ServiceWorker) =>
        onUpdate(async () => {
          await flush(); // rien ne doit être perdu au rechargement
          userRequestedUpdate = true;
          w.postMessage({ type: 'SKIP_WAITING' });
        });
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w);
        });
      });
      // Vérifie une mise à jour à chaque retour au premier plan (sans effet hors ligne).
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    } catch {
      /* hors ligne ou navigateur sans support : l'appli fonctionne quand même */
    }
  });
}
