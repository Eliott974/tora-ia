/* Service worker de Tora IA — généré au build (la liste des fichiers est injectée).
   Stratégie : tout est mis en cache à l'installation, puis servi depuis le cache.
   Aucune requête vers un autre site n'est jamais faite. */
const VERSION = '__VERSION__';
const ASSETS = __ASSETS__;
// Le nom du cache inclut le dossier de publication : deux copies de l'appli sur un même domaine
// (ex. utilisateur.github.io/a/ et /b/) ne se marchent pas dessus.
const PREFIX = 'tora-ia:' + new URL(self.registration.scope).pathname + ':';
const CACHE = PREFIX + VERSION;

self.addEventListener('install', (event) => {
  // cache: 'reload' : on contourne le cache HTTP du navigateur (GitHub Pages garde les fichiers
  // 10 minutes) pour ne jamais mélanger un ancien index.html avec les nouveaux fichiers.
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // jamais d'autre site
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      // ignoreVary : certains hébergeurs ajoutent « Vary: Origin » ou « Vary: Accept-Encoding »,
      // ce qui empêcherait de retrouver le fichier en cache hors ligne.
      const opts = { ignoreSearch: true, ignoreVary: true };
      const hit = (await cache.match(req, opts)) || (await cache.match(url.origin + url.pathname, opts));
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const shell = await cache.match('./index.html', opts);
        if (shell) return shell;
      }
      return fetch(req);
    }),
  );
});
