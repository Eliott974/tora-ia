/* Service worker de Tora IA — généré au build (la liste des fichiers est injectée).
   Stratégie : tout est mis en cache à l'installation, puis servi depuis le cache.
   Aucune requête vers un autre site n'est jamais faite. */
const VERSION = '196b707054b8';
const ASSETS = ["./","./assets/index-BAeo5Yj8.css","./assets/index-DL2UBLLe.js","./assets/niveau-01-BzwURNIA.js","./assets/niveau-01-CJ6juSrl.js","./assets/niveau-01-CVcq5Lqc.js","./assets/niveau-01-CiVXoQSQ.js","./assets/niveau-01-CpocArB1.js","./assets/niveau-01-D-vmpwuY.js","./assets/niveau-01-D75QprZ5.js","./assets/niveau-01-DihgY8w_.js","./assets/niveau-01-DrpVDiWU.js","./assets/niveau-01-Dv6To_5g.js","./assets/niveau-02-BSkA9y-E.js","./assets/niveau-02-BYKRoQDO.js","./assets/niveau-02-BoW4aLcm.js","./assets/niveau-02-BvVbOact.js","./assets/niveau-02-C92Q5ghy.js","./assets/niveau-02-CmcMwak1.js","./assets/niveau-02-DHiO_jTb.js","./assets/niveau-02-DnBhNEuh.js","./assets/niveau-02-GVEJxl0d.js","./assets/niveau-02-T2WCdkKw.js","./assets/niveau-03-BqsrXE5f.js","./assets/niveau-03-BrmEAi4G.js","./assets/niveau-03-Bsm8L8q4.js","./assets/niveau-03-C9PoADrG.js","./assets/niveau-03-CKlUuUpJ.js","./assets/niveau-03-DC3qEGO4.js","./assets/niveau-03-N0TleStJ.js","./assets/niveau-03-T2WgY6Kp.js","./assets/niveau-03-YYq2gzSX.js","./assets/niveau-03-ytr0_xqP.js","./assets/niveau-04-B__TaJNQ.js","./assets/niveau-04-ByaqRX2t.js","./assets/niveau-04-CN5proCy.js","./assets/niveau-04-Cd6wzWOY.js","./assets/niveau-04-D4It2GrW.js","./assets/niveau-04-DIvmhPVI.js","./assets/niveau-04-DTblSZkf.js","./assets/niveau-04-DduFynGX.js","./assets/niveau-04-DyXdBgw0.js","./assets/niveau-04-mmPmp53l.js","./assets/niveau-05-B2jD9lL2.js","./assets/niveau-05-CDtEiZfl.js","./assets/niveau-05-CG6G1ZrI.js","./assets/niveau-05-COgc_mtc.js","./assets/niveau-05-CaN_REO-.js","./assets/niveau-05-Coq-Gyrx.js","./assets/niveau-05-HyVjfugB.js","./assets/niveau-05-NOE9zYTX.js","./assets/niveau-05-ZbKxz4rP.js","./assets/niveau-05-aRvGuYk3.js","./assets/niveau-06-7zS4STUg.js","./assets/niveau-06-8rE76hD9.js","./assets/niveau-06-93EeeODQ.js","./assets/niveau-06-BHpZQsDy.js","./assets/niveau-06-BR7SM3uk.js","./assets/niveau-06-BsyXT0h2.js","./assets/niveau-06-C5AqfEa2.js","./assets/niveau-06-C6tsTiVe.js","./assets/niveau-06-DZrOR4ae.js","./assets/niveau-06-P6N7YiUO.js","./assets/niveau-07-8HIDYFRY.js","./assets/niveau-07-B3mcUMF4.js","./assets/niveau-07-BQm-sB3a.js","./assets/niveau-07-Bd9XqvHJ.js","./assets/niveau-07-C8Ock6QD.js","./assets/niveau-07-Cbz7gdCG.js","./assets/niveau-07-Cp01Vjke.js","./assets/niveau-07-D-w824V6.js","./assets/niveau-07-DCBUtgxS.js","./assets/niveau-07-DQoKh4Rs.js","./assets/niveau-08-5Gy8_m81.js","./assets/niveau-08-BmTujjaD.js","./assets/niveau-08-C-0McXz9.js","./assets/niveau-08-CG5NpCx6.js","./assets/niveau-08-COzfZg8E.js","./assets/niveau-08-D6RSfY7t.js","./assets/niveau-08-DLL_1yMB.js","./assets/niveau-08-ccUb9JLJ.js","./assets/niveau-08-htnslbss.js","./assets/niveau-08-zSaon0_3.js","./assets/niveau-09-AKkBTB7J.js","./assets/niveau-09-Bs9eJtSn.js","./assets/niveau-09-CUKFXnms.js","./assets/niveau-09-DMk8PeDx.js","./assets/niveau-09-DPAM7IkA.js","./assets/niveau-09-DyA9khze.js","./assets/niveau-09-EtIZl_Mj.js","./assets/niveau-09-a5tQcK6X.js","./assets/niveau-09-lcm9Qd-K.js","./assets/niveau-09-stZzAebS.js","./assets/niveau-10-B-oAk3zI.js","./assets/niveau-10-BX15_lcw.js","./assets/niveau-10-BYdVo5PT.js","./assets/niveau-10-BcIVTKtP.js","./assets/niveau-10-C42fRH2s.js","./assets/niveau-10-CUONjoBq.js","./assets/niveau-10-CtCCa8mc.js","./assets/niveau-10-DIdY7cYM.js","./assets/niveau-10-DrOkkseA.js","./assets/niveau-10-qjTUkl7f.js","./assets/niveau-11-BCi3O4FU.js","./assets/niveau-11-BeWwlJrM.js","./assets/niveau-11-BkXbkJPu.js","./assets/niveau-11-BoMHXxR0.js","./assets/niveau-11-BxJi1w5K.js","./assets/niveau-11-CKd6q_Na.js","./assets/niveau-11-C_W8rYY7.js","./assets/niveau-11-DDI8XBc3.js","./assets/niveau-11-DahgS3mW.js","./assets/niveau-11-PHskoDyD.js","./favicon.svg","./icons/apple-touch-icon.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png","./index.html","./manifest.webmanifest"];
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
