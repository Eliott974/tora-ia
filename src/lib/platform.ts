// Intégrations avec le navigateur : stockage persistant, service worker, mode installé.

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

type UpdateListener = (apply: () => void) => void;

/** Enregistre le service worker et prévient quand une nouvelle version est prête. */
export function registerServiceWorker(onUpdate: UpdateListener): void {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  let reloading = false;
  // Au tout premier lancement, l'activation du service worker change aussi le « contrôleur » :
  // on ne recharge que s'il y avait déjà une version active (donc lors d'une vraie mise à jour).
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading || !hadController) return;
    reloading = true;
    window.location.reload();
  });
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      const offer = (w: ServiceWorker) => onUpdate(() => w.postMessage({ type: 'SKIP_WAITING' }));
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
