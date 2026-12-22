// Vérifie la promesse « 100 % local et hors ligne après la première installation ».
import { test, expect, type Page } from '@playwright/test';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';

const DIST = join(process.cwd(), 'dist');
// Identifiants d'espaces de noms XML : ce sont des chaînes, jamais des adresses contactées.
const ALLOWED = [/^http:\/\/www\.w3\.org\/(2000\/svg|1999\/xlink|1999\/xhtml|1998\/Math\/MathML|XML\/1998\/namespace|2000\/xmlns\/)/];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test('aucune adresse externe dans les fichiers publiés', () => {
  const found: string[] = [];
  for (const file of walk(DIST)) {
    if (!/\.(html|js|css|json|webmanifest|svg)$/.test(file)) continue;
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(/(?:https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s"'`)<>]*/gi)) {
      const url = m[0];
      if (!url.startsWith('http')) continue;
      if (ALLOWED.some((re) => re.test(url))) continue;
      // Les sources citées dans le contenu pédagogique sont du texte affiché, jamais chargé.
      if (/content|niveau-/.test(file) || /assets\/niveau-/.test(file)) continue;
      found.push(`${file.replace(DIST, 'dist')}: ${url}`);
    }
  }
  expect(found).toEqual([]);
});

test('la politique de sécurité interdit les ressources externes', () => {
  const html = readFileSync(join(DIST, 'index.html'), 'utf8');
  expect(html).toContain("default-src 'self'");
  expect(html).toContain("connect-src 'self'");
  expect(html).not.toMatch(/<script[^>]+src=["']https?:/);
  expect(html).not.toMatch(/<link[^>]+href=["']https?:/);
});

/** Répond à la question affichée (n'importe quelle réponse complète), puis vérifie. */
async function answerCurrent(page: Page) {
  const vf = page.getByRole('radio', { name: 'Vrai', exact: true });
  if (await vf.count()) {
    await vf.click();
    // Les justifications sont affichées : on ne peut plus changer Vrai en Faux.
    await page.getByRole('radio', { name: 'Faux', exact: true }).click({ force: true });
    await expect(vf).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('radiogroup', { name: 'Justification' }).getByRole('radio').first().click();
  } else if (await page.locator('.order-seq').count()) {
    while (await page.locator('.chips .chip-btn').count()) await page.locator('.chips .chip-btn').first().click();
  } else if (await page.locator('.match').count()) {
    const lefts = page.locator('.match__col').first().locator('.match__item');
    for (let i = 0; i < (await lefts.count()); i++) {
      await lefts.nth(i).click();
      await page.locator('.match__item--right:not(.is-paired)').first().click();
    }
  } else if (await page.locator('.trous-text').count()) {
    while (await page.locator('.blank-options .chip-btn').count()) await page.locator('.blank-options .chip-btn').first().click();
  } else if (await page.locator('.lines').count()) {
    await page.locator('.line').first().click();
  } else {
    await page.locator('.choices button').first().click();
  }
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /Bonne réponse|Pas tout à fait/ })).toBeVisible();
}

/** Joue toute la partie en cours jusqu'à l'écran de fin. `tick` est appelé avant chaque réponse. */
async function playToEnd(page: Page, tick?: () => Promise<void>, answer: (p: Page) => Promise<void> = answerCurrent) {
  for (let i = 0; i < 20; i++) {
    // `count()` n'attend pas : on s'assure d'abord que la question (chargée en différé) ou la fin est affichée.
    await expect(page.locator('.exercise, .end').first()).toBeVisible();
    if (await page.locator('.end').count()) return;
    await tick?.();
    await answer(page);
    await page.waitForTimeout(500); // protection contre la double tape
    await page.getByRole('button', { name: /Continuer|Voir mon résultat/ }).first().click();
  }
  throw new Error("La partie ne s'est pas terminée après 20 questions");
}

test("fonctionne entièrement hors ligne après le premier chargement, sans requête externe", async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const external: string[] = [];
  context.on('request', (r) => {
    const u = new URL(r.url());
    if (!['http:', 'https:'].includes(u.protocol)) return; // blob:, data:
    if (u.origin !== origin) external.push(r.url());
  });

  // 1) Première visite en ligne : le service worker installe tout.
  await page.goto('/');
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    return !!reg.active;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  // 2) Coupure réseau.
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Fondations des LLM' })).toBeVisible();

  // 3) Un niveau complet, hors ligne.
  await page.getByRole('button', { name: /Monde 1, niveau 1 : Ce qu'est un LLM/ }).click();
  await page.getByRole('button', { name: /C'est parti/ }).click();
  await playToEnd(page);
  await expect(page.getByRole('heading', { level: 1, name: /Niveau terminé/ })).toBeVisible();
  await page.getByRole('button', { name: 'Continuer' }).click();

  // 4) La progression est conservée après rechargement, toujours hors ligne.
  await page.reload();
  await expect(page.getByRole('button', { name: /Monde 1, niveau 1 : Ce qu'est un LLM, (terminé|parfait)/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Monde 1, niveau 2 : Tokens et tokenisation, disponible/ })).toBeVisible();

  // 5) Les autres écrans marchent aussi hors ligne.
  await page.getByRole('link', { name: 'Réglages' }).click();
  await expect(page.getByRole('heading', { name: 'Réglages' })).toBeVisible();
  await page.getByRole('link', { name: 'Profil' }).click();
  await expect(page.getByText('niveau terminé', { exact: true })).toBeVisible();

  expect(external, 'requêtes vers un autre site').toEqual([]);
});

test('mise à jour publiée sous un sous-dossier, avec cache serveur : proposée, appliquée, sans écran blanc ni perte', async ({ browser }) => {
  // Reproduit GitHub Pages : appli sous /depot/, fichiers gardés 10 minutes en cache (max-age=600).
  const dir = mkdtempSync(join(tmpdir(), 'tora-dist-'));
  cpSync(DIST, dir, { recursive: true });
  const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
    '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png' };
  const server = createServer((req, res) => {
    const url = new URL(req.url!, 'http://x');
    if (!url.pathname.startsWith('/depot/')) return void res.writeHead(404).end();
    let path = decodeURIComponent(url.pathname.slice('/depot'.length));
    if (path.endsWith('/')) path += 'index.html';
    try {
      const body = readFileSync(join(dir, path));
      const cache = path === '/sw.js' ? 'no-cache' : 'max-age=600';
      res.writeHead(200, { 'Content-Type': types[extname(path)] ?? 'application/octet-stream', 'Cache-Control': cache });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>((r) => server.listen(0, r));
  const base = `http://localhost:${(server.address() as AddressInfo).port}/depot/`;
  const context = await browser.newContext({ serviceWorkers: 'allow' });
  const page = await context.newPage();
  try {
    // Première visite, sans rechargement : la mise à jour arrive dans la même session.
    await page.goto(base);
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

    // Un niveau complet avant la mise à jour.
    await page.getByRole('button', { name: /Monde 1, niveau 1 : Ce qu'est un LLM/ }).click();
    await page.getByRole('button', { name: /C'est parti/ }).click();
    await playToEnd(page);
    await expect(page.getByRole('heading', { level: 1, name: /Niveau terminé/ })).toBeVisible();
    await page.getByRole('button', { name: 'Continuer' }).click();

    // « Publication » d'une nouvelle version : le fichier principal change de nom et l'ancien disparaît.
    const oldJs = readdirSync(join(dir, 'assets')).find((f) => /^index-.*\.js$/.test(f))!;
    const newJs = 'index-NOUVEAU.js';
    cpSync(join(dir, 'assets', oldJs), join(dir, 'assets', newJs));
    rmSync(join(dir, 'assets', oldJs));
    for (const f of ['index.html', 'sw.js']) {
      const p = join(dir, f);
      writeFileSync(p, readFileSync(p, 'utf8').replaceAll(oldJs, newJs));
    }
    const sw = join(dir, 'sw.js');
    writeFileSync(sw, readFileSync(sw, 'utf8').replace(/const VERSION = '[^']+'/, "const VERSION = 'nouvelle-version'"));

    await page.evaluate(() => window.scrollTo(0, 100_000)); // la carte défile : le bandeau doit rester à l'écran
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update());
    await expect(page.getByText('Une nouvelle version de Tora est prête.')).toBeInViewport({ ratio: 1, timeout: 15_000 });
    await Promise.all([
      page.waitForEvent('framenavigated'),
      page.getByRole('button', { name: 'Mettre à jour', exact: true }).click(),
    ]);
    await page.waitForLoadState('load');
    await expect(page.getByRole('heading', { name: 'Fondations des LLM' })).toBeVisible();
    expect(await page.evaluate(() => [...document.scripts].map((s) => s.src).join())).toContain(newJs);
    await expect
      .poll(() => page.evaluate(async () => (await caches.keys()).join()).catch(() => ''), { timeout: 15_000 })
      .toBe('tora-ia:/depot/:nouvelle-version');
    await expect(page.getByRole('button', { name: /Monde 1, niveau 1 : Ce qu'est un LLM, (terminé|parfait)/ })).toBeVisible();

    // Hors ligne après la mise à jour : toujours pas d'écran blanc.
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('button', { name: /Monde 1, niveau 2 : Tokens et tokenisation, disponible/ })).toBeVisible();
  } finally {
    await context.close();
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("un niveau verrouillé reste inaccessible par son adresse directe", async ({ page }) => {
  await page.goto('/#/niveau/m01-n03');
  await expect(page.getByText('Ce niveau est encore verrouillé.')).toBeVisible();
  await expect(page.getByRole('button', { name: /C'est parti/ })).toHaveCount(0);
});

test('une double tape sur Vérifier ne saute pas l\'explication', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Monde 1, niveau 1 :/ }).click();
  await page.getByRole('button', { name: /C'est parti/ }).click();
  await page.locator('.choices button').first().click();
  const btn = page.locator('.sticky-footer button');
  await btn.click();
  await btn.click(); // seconde tape immédiate, au même endroit
  await expect(page.getByText(/Question 1 \/ \d+/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Pourquoi' })).toBeVisible();
});

test('sur plusieurs jours : objectif, coffre, garde-robe, révisions et série', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-03-10T10:00:00') });
  await page.goto('/');
  await page.getByRole('button', { name: /Monde 1, niveau 1 :/ }).click();
  await page.getByRole('button', { name: /C'est parti/ }).click();
  // ~1 min par question : l'objectif de 10 min est atteint pendant le niveau.
  await playToEnd(page, () => page.clock.fastForward(60_000));
  await expect(page.getByText('Objectif du jour atteint !')).toBeVisible();
  await expect(page.getByText(/Série : 1 jour/)).toBeVisible();

  // Coffre → garde-robe → équiper la récompense.
  await page.getByRole('button', { name: /Ouvrir mon coffre/ }).click();
  await page.getByRole('button', { name: /Ouvrir un coffre/ }).click();
  await expect(page.getByText(/Tu as gagné/)).toBeVisible();
  const won = page.locator('.swatch:not([disabled])').filter({ hasNot: page.getByText('Orange classique') }).filter({ hasNot: page.getByText('Aucun') });
  await expect(won).toHaveCount(1);
  await won.click();
  await expect(won).toHaveAttribute('aria-checked', 'true');

  // Le lendemain : les erreurs reviennent en révision, la série passe à 2.
  await page.clock.setSystemTime(new Date('2026-03-11T09:00:00'));
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Révisions/ })).toContainText('à revoir');
  await page.getByRole('button', { name: /Révisions/ }).click();
  await page.getByRole('button', { name: /^Réviser/ }).click();
  await playToEnd(page);
  await expect(page.getByRole('heading', { name: 'Révisions terminées' })).toBeVisible();
  await expect(page.getByText(/Série : 2 jours/)).toBeVisible();
  await page.getByRole('button', { name: 'Continuer' }).click();
  await expect(page.locator('.stat--flame b')).toHaveText('2');
});

test('défi du jour : fermé avant le premier niveau, puis 5 questions, marqué comme relevé', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Défi du jour/ }).click();
  await expect(page.getByText(/Termine ton premier niveau/)).toBeVisible();
  await page.getByRole('button', { name: 'Retour au parcours' }).click();
  await page.getByRole('button', { name: /Monde 1, niveau 1 :/ }).click();
  await page.getByRole('button', { name: /C'est parti/ }).click();
  await playToEnd(page);
  await page.getByRole('button', { name: 'Continuer' }).click();
  await page.getByRole('button', { name: /Défi du jour/ }).click();
  await page.getByRole('button', { name: 'Relever le défi' }).click();
  await playToEnd(page);
  await expect(page.getByRole('heading', { name: 'Défi terminé !' })).toBeVisible();
  await expect(page.getByText('Défi du jour relevé')).toBeVisible();
  await page.getByRole('button', { name: 'Continuer' }).click();
  await expect(page.getByRole('button', { name: /Défi du jour/ })).toContainText('Relevé');
});

test('badges et profil', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Monde 1, niveau 1 :/ }).click();
  await page.getByRole('button', { name: /C'est parti/ }).click();
  await playToEnd(page);
  await expect(page.getByText(/Nouveaux? badges?/)).toBeVisible();
  await page.getByRole('button', { name: 'Continuer' }).click();
  await page.getByRole('link', { name: 'Profil' }).click();
  await page.getByRole('link', { name: /Badges/ }).click();
  await expect(page.getByText(/\d+ \/ \d+ obtenus/)).toBeVisible();
  await expect(page.locator('.badge.is-got')).not.toHaveCount(0);
});

test('les 4 types interactifs se jouent jusqu\'au bout (niveaux 1 à 3)', async ({ page }) => {
  await page.goto('/');
  for (const n of [1, 2, 3]) {
    await page.getByRole('button', { name: new RegExp(`Monde 1, niveau ${n} :`) }).click();
    await page.getByRole('button', { name: /C'est parti/ }).click();
    await playToEnd(page);
    await expect(page.getByRole('heading', { level: 1, name: /Niveau terminé/ })).toBeVisible();
    await page.getByRole('button', { name: 'Continuer' }).click();
  }
  await expect(page.getByRole('button', { name: /Monde 1, niveau 4 :/ })).toBeVisible();
});

// ---------- Bonnes réponses, d'après le contenu lui-même ----------
const LEVELS = [1, 2, 3].map((n) => JSON.parse(readFileSync(join(process.cwd(), `content/monde-01/niveau-0${n}.json`), 'utf8')));
const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// `\s` accepte aussi les espaces insécables ajoutés à l'affichage.
const exact = (page: Page, text: string) => page.locator('span', { hasText: new RegExp(`^${esc(text).replaceAll(' ', '\\s')}$`) });

async function answerRight(page: Page) {
  const cls = (await page.locator('.exercise').getAttribute('class')) ?? '';
  const type = /exercise--(ordre|relier|trous|erreur)/.exec(cls)?.[1];
  if (!type) return answerCurrent(page);
  const q = (await page.locator('.question').first().innerText()).replaceAll('\u00a0', ' ').trim(); // espaces insécables à l'affichage
  const ex = LEVELS.flatMap((l) => l.exercises).find((e: any) => e.type === type && e.question.replace(/\*\*|`/g, '').trim() === q);
  expect(ex, `exercice introuvable : ${q}`).toBeTruthy();
  if (type === 'ordre') {
    for (const it of ex.items) await page.locator('.chips .chip-btn').filter({ has: exact(page, it.text) }).click();
  } else if (type === 'relier') {
    for (const p of ex.pairs) {
      await page.locator('.match__col').first().locator('.match__item').filter({ has: exact(page, p.left) }).click();
      await page.locator('.match__item--right').filter({ has: exact(page, p.right) }).click();
    }
  } else if (type === 'trous') {
    const order = [...ex.text.matchAll(/\{\{([a-z0-9]+)\}\}/g)].map((m: RegExpMatchArray) => m[1]);
    for (let i = 0; i < order.length; i++) {
      await page.locator('.blank').nth(i).click();
      const b = ex.blanks.find((x: any) => x.id === order[i]);
      await page.locator('.blank-options').getByRole('button', { name: b.answer, exact: true }).click();
    }
  } else if (type === 'erreur') {
    for (const l of ex.lines.filter((l: any) => l.error)) await page.locator('.line').filter({ hasText: l.text }).click();
  }
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Bonne réponse !' }), `${type} : la bonne réponse doit être acceptée`).toBeVisible();
}

test('ordre, relier, trous, erreur : la bonne réponse est reconnue comme juste', async ({ page }) => {
  await page.goto('/');
  for (const n of [1, 2, 3]) {
    await page.getByRole('button', { name: new RegExp(`Monde 1, niveau ${n} :`) }).click();
    await page.getByRole('button', { name: /C'est parti/ }).click();
    await playToEnd(page, undefined, answerRight);
    await page.getByRole('button', { name: 'Continuer' }).click();
  }
});

test("aucun débordement horizontal sur le plus petit iPhone, texte en A++", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const noOverflow = async (where: string) => {
    await expect(page.locator('html'), `texte A++ actif : ${where}`).toHaveAttribute('data-text', '3');
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(sw, `débordement : ${where}`).toBeLessThanOrEqual(cw);
  };
  await page.goto('http://localhost:4174/#/reglages');
  await page.getByRole('radio', { name: 'A++' }).click();
  await page.waitForTimeout(600); // laisse l'enregistrement se faire avant de recharger
  await noOverflow('réglages');
  for (const n of [1, 2, 3]) {
    await page.goto('http://localhost:4174/');
    await noOverflow('carte');
    await page.getByRole('button', { name: new RegExp(`Monde 1, niveau ${n} :`) }).click();
    await page.getByRole('button', { name: /C'est parti/ }).click();
    await playToEnd(page, () => noOverflow(`niveau ${n}`), async (p) => {
      await answerCurrent(p);
      await noOverflow(`niveau ${n}, après correction`);
    });
    await noOverflow(`fin du niveau ${n}`);
    await page.getByRole('button', { name: 'Continuer' }).click();
  }
  for (const path of ['#/profil', '#/badges', '#/garde-robe', '#/revisions', '#/defi']) {
    await page.goto('http://localhost:4174/' + path);
    await page.waitForTimeout(300);
    await noOverflow(path);
  }
  await context.close();
});

test("réglages : le message de confirmation reste visible en bas de page, et l'export est un seul fichier", async ({ page }) => {
  // Imite le partage d'iOS et garde ce que l'appli lui transmet.
  await page.addInitScript(() => {
    Object.assign(navigator, {
      canShare: () => true,
      share: async (d: ShareData) => { (window as any).__shared = { keys: Object.keys(d), files: d.files?.length, text: await d.files![0].text() }; },
    });
  });
  await page.goto('/#/reglages');
  await page.getByRole('button', { name: 'Exporter ma progression' }).click();
  await expect(page.getByText(/Sauvegarde exportée/)).toBeInViewport({ ratio: 1 });
  // Même si une mise à jour attend, son bandeau (collé au même endroit) ne doit pas recouvrir le message.
  const onTop = await page.evaluate(() => {
    const notice = document.createElement('div');
    notice.className = 'notices';
    notice.innerHTML = '<div class="banner banner--info" style="height:80px">Mise à jour</div>';
    document.querySelector('.app')!.prepend(notice);
    window.scrollTo(0, 100_000);
    const msg = document.querySelector('.settings__msg')!;
    const r = msg.getBoundingClientRect();
    return msg.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  });
  expect(onTop).toBe(true);
  const shared = await page.evaluate(() => (window as any).__shared);
  expect(shared.keys, 'un titre ou un texte devient un second fichier sur iOS').toEqual(['files']);
  expect(shared.files).toBe(1);
  expect(JSON.parse(shared.text).save.lastExportAt).toBeTruthy();
});
