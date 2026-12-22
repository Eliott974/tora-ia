// Vérifie la promesse « 100 % local et hors ligne après la première installation ».
import { test, expect, type Locator, type Page } from '@playwright/test';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { buildExport } from '../../src/lib/save';
import { simulate } from '../parcours-sim';

// Les longs parcours se jouent sans animations (plus rapides) ; les tests de gestes, plus bas, les gardent.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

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

/**
 * Active le bouton du bas. L'appli ignore les tapes trop rapides après un changement de page (test « double tape ») ;
 * les longs parcours envoient un clic direct, qui n'est pas concerné, pour ne pas attendre à chaque page.
 */
async function press(page: Page, name: string | RegExp) {
  const b = page.locator('.pager__footer').getByRole('button', { name });
  await expect(b).toBeEnabled();
  await b.dispatchEvent('click');
}
/** Touche « Suite » jusqu'à la dernière page. */
async function toLastPage(page: Page) {
  while (await page.locator('.pager__footer').getByRole('button', { name: 'Suite' }).count()) await press(page, 'Suite');
}

/** Touche un élément en tournant d'abord les pages s'il n'est pas sur la page affichée. */
async function tap(page: Page, target: Locator) {
  const width = page.viewportSize()!.width;
  // L'appli tourne parfois la page d'elle-même (élément suivant à placer) : le bouton visé peut alors changer
  // pendant le geste. On remesure donc la position au lieu d'attendre ce bouton.
  const turn = (name: string) => page.locator('.pager__footer').getByRole('button', { name }).dispatchEvent('click', {}, { timeout: 1000 }).catch(() => {});
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(i ? 320 : 60); // fin du glissement de page
    const box = (await target.boundingBox())!;
    if (box.x >= width) await turn('Suite');
    else if (box.x + box.width <= 0) await turn('Page précédente');
    else return target.click();
  }
  throw new Error('élément introuvable sur les pages');
}

/** Passe le cours et commence les questions. */
async function begin(page: Page) {
  await expect(page.locator('.card-screen')).toBeVisible();
  await toLastPage(page);
  await press(page, /C'est parti/);
}

/** Tourne les pages jusqu'à « Vérifier », puis vérifie. */
async function check(page: Page) {
  await toLastPage(page);
  await press(page, 'Vérifier');
  await expect(page.getByRole('heading', { level: 2, name: /Bonne réponse|Pas tout à fait/ })).toBeVisible();
}

/** Répond à la question affichée (n'importe quelle réponse complète), puis vérifie. */
async function answerCurrent(page: Page) {
  const vf = page.getByRole('radio', { name: 'Vrai', exact: true });
  if (await vf.count()) {
    await tap(page, vf);
    const faux = page.getByRole('radio', { name: 'Faux', exact: true });
    await page.waitForTimeout(320);
    // Les justifications sont affichées (parfois sur la page suivante) : on ne peut plus changer Vrai en Faux.
    if ((await faux.boundingBox())!.x < 0) await press(page, 'Page précédente');
    await page.waitForTimeout(320);
    await faux.click({ force: true });
    await expect(vf).toHaveAttribute('aria-checked', 'true');
    await tap(page, page.getByRole('radiogroup', { name: 'Justification' }).getByRole('radio').first());
  } else if (await page.locator('.order-seq').count()) {
    while (await page.locator('.chips .chip-btn').count()) await tap(page, page.locator('.chips .chip-btn').first());
  } else if (await page.locator('.match__col').count()) {
    const free = page.locator('.match__item--right:not(.is-paired)');
    while (await free.count()) {
      // Deux colonnes : on choisit un terme. Un terme à la fois : le suivant est proposé tout seul.
      const left = page.locator('.match .match__col').first().locator('.match__item:not(.is-paired)').first();
      if (await left.count()) await tap(page, left);
      await tap(page, free.first());
    }
  } else if (await page.locator('.trous-text').count()) {
    while (await page.locator('.blank-options .chip-btn').count()) await page.locator('.blank-options .chip-btn').first().click();
  } else if (await page.locator('.lines').count()) {
    await tap(page, page.locator('.line').first());
  } else {
    await tap(page, page.locator('.choices button').first());
  }
  await check(page);
}

/** Lit toutes les pages de l'explication, puis passe à la suite. */
async function nextQuestion(page: Page) {
  await toLastPage(page);
  await press(page, /Continuer|Mon résultat/);
}

/** Écran de fin : tourne les pages puis « Continuer ». */
async function leaveEnd(page: Page) {
  await expect(page.locator('.end')).toBeVisible();
  // L'appli place le focus (VoiceOver) sur le titre, donc sur la page 1 : on attend que ce soit fait avant de tourner.
  await expect(page.locator('.end__title')).toBeFocused();
  await toLastPage(page);
  await press(page, 'Continuer');
}

/** Joue toute la partie en cours jusqu'à l'écran de fin. `tick` est appelé avant chaque réponse. */
async function playToEnd(page: Page, tick?: () => Promise<void>, answer: (p: Page) => Promise<void> = answerCurrent) {
  for (let i = 0; i < 20; i++) {
    // `count()` n'attend pas : on s'assure d'abord que la question (chargée en différé) ou la fin est affichée.
    await expect(page.locator('.exercise, .end').first()).toBeVisible();
    if (await page.locator('.end').count()) return;
    await tick?.();
    await answer(page);
    await nextQuestion(page);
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
  await begin(page);
  await playToEnd(page);
  await expect(page.getByRole('heading', { level: 1, name: /Niveau terminé/ })).toBeVisible();
  await leaveEnd(page);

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
  const context = await browser.newContext({ serviceWorkers: 'allow', reducedMotion: 'reduce' });
  const page = await context.newPage();
  try {
    // Première visite, sans rechargement : la mise à jour arrive dans la même session.
    await page.goto(base);
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

    // Un niveau complet avant la mise à jour.
    await page.getByRole('button', { name: /Monde 1, niveau 1 : Ce qu'est un LLM/ }).click();
    await begin(page);
    await playToEnd(page);
    await expect(page.getByRole('heading', { level: 1, name: /Niveau terminé/ })).toBeVisible();
    await leaveEnd(page);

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

test('sur plusieurs jours : objectif, coffre, garde-robe, révisions et série', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-03-10T10:00:00') });
  await page.goto('/');
  await page.getByRole('button', { name: /Monde 1, niveau 1 :/ }).click();
  await begin(page);
  // ~1 min par question : l'objectif de 10 min est atteint pendant le niveau.
  await playToEnd(page, () => page.clock.fastForward(60_000));
  await expect(page.getByText('Objectif du jour atteint !')).toBeVisible();
  await expect(page.getByText(/Série : 1 jour/)).toBeVisible();

  // Coffre → garde-robe → équiper la récompense.
  await tap(page, page.getByRole('button', { name: /Ouvrir mon coffre/ }));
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
  await leaveEnd(page);
  await expect(page.locator('.stat--flame b')).toHaveText('2');
});

test('défi du jour : fermé avant le premier niveau, puis 5 questions, marqué comme relevé', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Défi du jour/ }).click();
  await expect(page.getByText(/Termine ton premier niveau/)).toBeVisible();
  await page.getByRole('button', { name: 'Retour au parcours' }).click();
  await page.getByRole('button', { name: /Monde 1, niveau 1 :/ }).click();
  await begin(page);
  await playToEnd(page);
  await leaveEnd(page);
  await page.getByRole('button', { name: /Défi du jour/ }).click();
  await page.getByRole('button', { name: 'Relever le défi' }).click();
  await playToEnd(page);
  await expect(page.getByRole('heading', { name: 'Défi terminé !' })).toBeVisible();
  await expect(page.getByText('Défi du jour relevé')).toBeVisible();
  await leaveEnd(page);
  await expect(page.getByRole('button', { name: /Défi du jour/ })).toContainText('Relevé');
});

test('badges et profil', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Monde 1, niveau 1 :/ }).click();
  await begin(page);
  await playToEnd(page);
  await expect(page.getByText(/Nouveaux? badges?/)).toBeVisible();
  await leaveEnd(page);
  await page.getByRole('link', { name: 'Profil' }).click();
  await page.getByRole('link', { name: /Badges/ }).click();
  await expect(page.getByText(/\d+ \/ \d+ obtenus/)).toBeVisible();
  await expect(page.locator('.badge.is-got')).not.toHaveCount(0);
});

test('après plus d\'un an : sauvegarde importée, parcours terminé, profil, badges, garde-robe, défi et révisions marchent', async ({ page }) => {
  const { save } = simulate({ days: 400, seed: 'e2e', skill: 0.7 });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.install({ time: new Date('2027-02-10T10:00:00') });
  await page.goto('/#/reglages');
  await page.locator('input[type=file]').setInputFiles({ name: 'sauvegarde.json', mimeType: 'application/json', buffer: Buffer.from(buildExport(save)) });
  await page.getByRole('button', { name: 'Remplacer ma progression' }).click();
  await expect(page.getByText('Progression importée.')).toBeVisible();
  await page.goto('/');
  await page.reload(); // la progression doit survivre au rechargement
  await expect(page.getByRole('heading', { name: 'Parcours terminé !' })).toBeVisible();
  await expect(page.getByText('11 / 11 niveaux')).toHaveCount(10);
  await expect(page.locator('.path__item--next')).toHaveCount(0);
  await page.getByRole('link', { name: 'Profil' }).click();
  await expect(page.locator('main h1')).toBeVisible();
  await page.getByRole('link', { name: /Badges/ }).click();
  await expect(page.locator('.badge.is-got').first()).toBeVisible();
  await page.goto('/#/garde-robe');
  await expect(page.locator('.swatch').first()).toBeVisible();
  await page.goto('/#/defi');
  await expect(page.getByRole('button', { name: 'Relever le défi' })).toBeVisible();
  await page.goto('/#/');
  await page.getByRole('button', { name: /Révisions/ }).click();
  await page.getByRole('button', { name: /^Réviser/ }).click();
  await playToEnd(page);
  await expect(page.getByRole('heading', { name: 'Révisions terminées' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('les 4 types interactifs se jouent jusqu\'au bout (niveaux 1 à 3)', async ({ page }) => {
  await page.goto('/');
  for (const n of [1, 2, 3]) {
    await page.getByRole('button', { name: new RegExp(`Monde 1, niveau ${n} :`) }).click();
    await begin(page);
    await playToEnd(page);
    await expect(page.getByRole('heading', { level: 1, name: /Niveau terminé/ })).toBeVisible();
    await leaveEnd(page);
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
    for (const it of ex.items) await tap(page, page.locator('.chips .chip-btn').filter({ has: exact(page, it.text) }));
  } else if (type === 'relier') {
    for (const p of ex.pairs) {
      if (await page.locator('.match').count()) {
        await tap(page, page.locator('.match__col').first().locator('.match__item').filter({ has: exact(page, p.left) }));
      } else {
        const label = new RegExp(`^Terme \\d+ : ${esc(p.left).replaceAll(' ', '\\s')}(, déjà relié)?$`);
        await tap(page, page.locator('.match-steps').getByRole('button', { name: label }));
      }
      await tap(page, page.locator('.match__item--right').filter({ has: exact(page, p.right) }));
    }
  } else if (type === 'trous') {
    const order = [...ex.text.matchAll(/\{\{([a-z0-9]+)\}\}/g)].map((m: RegExpMatchArray) => m[1]);
    for (let i = 0; i < order.length; i++) {
      await tap(page, page.locator('.blank').nth(i));
      const b = ex.blanks.find((x: any) => x.id === order[i]);
      await page.locator('.blank-options').getByRole('button', { name: b.answer, exact: true }).click();
    }
  } else if (type === 'erreur') {
    for (const l of ex.lines.filter((l: any) => l.error)) await tap(page, page.locator('.line').filter({ hasText: l.text }));
  }
  await check(page);
  await expect(page.getByRole('heading', { level: 2, name: 'Bonne réponse !' }), `${type} : la bonne réponse doit être acceptée`).toBeVisible();
}

test('ordre, relier, trous, erreur : la bonne réponse est reconnue comme juste', async ({ page }) => {
  await page.goto('/');
  for (const n of [1, 2, 3]) {
    await page.getByRole('button', { name: new RegExp(`Monde 1, niveau ${n} :`) }).click();
    await begin(page);
    await playToEnd(page, undefined, answerRight);
    await leaveEnd(page);
  }
});

test("aucun débordement horizontal sur le plus petit iPhone, texte en A++", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const noOverflow = async (where: string) => {
    await expect(page.locator('html'), `texte A++ actif : ${where}`).toHaveAttribute('data-text', '3');
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(sw, `débordement : ${where}`).toBeLessThanOrEqual(cw);
    if (await page.locator('.app--level').count()) {
      const [sh, ch] = await page.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.clientHeight]);
      expect(sh, `défilement vertical : ${where}`).toBeLessThanOrEqual(ch);
    }
  };
  await page.goto('http://localhost:4174/#/reglages');
  await page.getByRole('radio', { name: 'A++' }).click();
  await page.waitForTimeout(600); // laisse l'enregistrement se faire avant de recharger
  await noOverflow('réglages');
  for (const n of [1, 2, 3]) {
    await page.goto('http://localhost:4174/');
    await noOverflow('carte');
    await page.getByRole('button', { name: new RegExp(`Monde 1, niveau ${n} :`) }).click();
    await begin(page);
    await playToEnd(page, () => noOverflow(`niveau ${n}`), async (p) => {
      await answerCurrent(p);
      await noOverflow(`niveau ${n}, après correction`);
    });
    await noOverflow(`fin du niveau ${n}`);
    await leaveEnd(page);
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

test.describe('gestes, avec les animations', () => {
test.use({ contextOptions: { reducedMotion: 'no-preference' } });

test('une double tape sur Vérifier ne saute pas l\'explication', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Monde 1, niveau 1 :/ }).click();
  await begin(page);
  await tap(page, page.locator('.choices button').first());
  await page.waitForTimeout(400);
  const box = (await page.getByRole('button', { name: 'Vérifier' }).boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.click(x, y);
  await page.mouse.click(x, y); // seconde tape immédiate, au même endroit
  await expect(page.getByText(/Question 1 \/ \d+/)).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: /Bonne réponse|Pas tout à fait/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Page précédente' }), 'la seconde tape ne doit pas non plus tourner la page').toHaveCount(0);
});

/** Glisse le doigt horizontalement sur la zone de lecture. */
async function swipe(page: Page, dx: number, dy = 0, pause = 400, from = dx < 0 ? 320 : 80) {
  const cdp = await page.context().newCDPSession(page);
  const x = from;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: 300 }] });
  for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 6, y: 300 + (dy * i) / 6 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(pause);
}

test('juste après un balayage, le bouton et les réponses réagissent dès la première tape', async ({ page }) => {
  await page.goto('/#/niveau/m01-n01');
  const dots = page.locator('.pager__dots');
  await expect(dots).toContainText('Page 1 sur');
  const pages = await dots.locator('i').count();
  for (let i = 1; i < pages; i++) await swipe(page, -200, 0, i < pages - 1 ? 400 : 0);
  const start = (await page.getByRole('button', { name: /C'est parti/ }).boundingBox())!;
  await page.touchscreen.tap(start.x + start.width / 2, start.y + start.height / 2);
  await expect(page.locator('.choices')).toBeVisible({ timeout: 1000 });
  await page.waitForTimeout(400);
  await swipe(page, -150, 0, 0);
  const choice = (await page.locator('.choice').first().boundingBox())!;
  await page.touchscreen.tap(choice.x + choice.width / 2, choice.y + choice.height / 2);
  await expect(page.locator('.choice.is-selected')).toHaveCount(1);
});

for (const installed of [true, false]) {
  test(`balayage depuis le bord gauche : ${installed ? "page précédente dans l'appli installée" : 'laissé à Safari sinon'}`, async ({ page }) => {
    if (installed) await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
    await page.goto('/#/niveau/m01-n01');
    const dots = page.locator('.pager__dots');
    await expect(dots).toContainText('Page 1 sur');
    await swipe(page, -200);
    await expect(dots).toContainText('Page 2 sur');
    await swipe(page, 200, 0, 400, 5);
    await expect(dots).toContainText(installed ? 'Page 1 sur' : 'Page 2 sur');
  });
}

test("enregistrement impossible : on propose d'exporter, jamais de relancer", async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Monde 1, niveau 1 :/ }).waitFor();
  await page.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new Error('disque plein'); }; });
  await page.getByRole('link', { name: 'Réglages' }).click();
  await page.getByRole('radio', { name: '15 min' }).or(page.getByRole('button', { name: '15 min' })).first().click();
  await expect(page.getByText(/Impossible d'enregistrer/)).toBeVisible();
  await page.getByRole('link', { name: 'Parcours' }).click();
  await expect(page.getByRole('button', { name: 'Relancer' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Exporter' }).click();
  await expect(page.getByRole('button', { name: /Exporter ma progression/ })).toBeVisible();
});

test("appli installée sur iPhone : aucun historique, le geste retour d'iOS n'a rien à faire glisser", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await page.goto('/');
  const start = await page.evaluate(() => history.length);
  await page.getByRole('link', { name: 'Profil' }).click();
  await page.getByRole('link', { name: /Badges/ }).click();
  await page.getByRole('button', { name: 'Retour au profil' }).click();
  await page.getByRole('link', { name: 'Parcours' }).click();
  await page.getByRole('button', { name: /Monde 1, niveau 1 :/ }).click();
  await begin(page);
  await expect(page.getByText(/Question 1 \/ \d+/)).toBeVisible();
  await page.getByRole('button', { name: 'Quitter' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Quitter' }).click();
  await expect(page.getByRole('heading', { name: 'Fondations des LLM' })).toBeVisible();
  // Chromium compte aussi la page vide de départ : `Runner` peut donc ajouter sa seule entrée de garde.
  expect(await page.evaluate(() => history.length) - start).toBeLessThanOrEqual(1);
});

test('le cours se balaye au doigt, sans jamais défiler vers le bas', async ({ page }) => {
  await page.goto('/#/niveau/m01-n01');
  const first = page.locator('.lesson-card li').first();
  await expect(first).toBeInViewport({ ratio: 1 });
  await swipe(page, -200);
  await expect(first).not.toBeInViewport();
  await expect(page.locator('.pager__dots')).toContainText('Page 2 sur');
  await swipe(page, 200);
  await expect(first).toBeInViewport({ ratio: 1 });
  await swipe(page, 0, -200); // vers le haut : rien ne bouge
  await expect(first).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('un balayage qui commence sur une réponse ne la choisit pas', async ({ page }) => {
  await page.goto('/#/niveau/m01-n01');
  await begin(page);
  await expect(page.locator('.choices')).toBeVisible();
  await swipe(page, -150);
  await swipe(page, 150);
  await expect(page.locator('.choice.is-selected')).toHaveCount(0);
});

});

test('revoir la question après la correction : même ordre des réponses, puis retour à l\'explication', async ({ page }) => {
  await page.goto('/#/niveau/m01-n01');
  await begin(page);
  await expect(page.locator('.choices')).toBeVisible();
  const before = await page.locator('.choice__text').allInnerTexts();
  await answerCurrent(page);
  await page.waitForTimeout(370);
  await page.getByRole('button', { name: 'Revoir la question' }).click();
  await expect(page.locator('.choice.is-correct')).toHaveCount(1);
  expect(await page.locator('.choice__text').allInnerTexts()).toEqual(before);
  await toLastPage(page);
  await press(page, "Voir l'explication");
  await expect(page.getByRole('heading', { name: 'Pourquoi' })).toBeVisible();
  await expect(page.getByText(/Question 1 \/ \d+/)).toBeVisible();
});

test('le geste retour pendant une partie demande confirmation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Monde 1, niveau 1 :/ }).click();
  await begin(page);
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => history.back());
    await expect(page.getByRole('dialog', { name: 'Quitter ?' })).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Continuer' }).click();
    await expect(page.getByText(/Question 1 \/ \d+/)).toBeVisible();
  }
  await page.evaluate(() => history.back());
  await page.getByRole('dialog').getByRole('button', { name: 'Quitter' }).click();
  await expect(page.getByRole('heading', { name: 'Fondations des LLM' })).toBeVisible();
});

test('relier, un terme à la fois : défaire une paire la remet tout de suite à relier', async ({ page }) => {
  let seen = 0;
  await page.goto('/#/niveau/m01-n01');
  await begin(page);
  await playToEnd(page); // ouvre le niveau 2, qui contient un « Relier » trop long pour deux colonnes
  await leaveEnd(page);
  await page.getByRole('button', { name: /Monde 1, niveau 2 :/ }).click();
  await begin(page);
  await playToEnd(page, undefined, async (p) => {
    if (!(await p.locator('.match-steps').count())) return answerCurrent(p);
    const free = p.locator('.match__item--right:not(.is-paired)');
    while (await free.count()) await tap(p, free.first());
    await expect(p.locator('.match-term')).toContainText('Tout est relié');
    await tap(p, p.locator('.match__item--right').first());
    await expect(p.locator('.match-term')).not.toContainText('Tout est relié');
    await tap(p, free.first());
    await expect(p.locator('.match-term')).toContainText('Tout est relié');
    seen++;
    await check(p);
  });
  expect(seen, 'le parcours doit contenir un exercice affiché un terme à la fois').toBeGreaterThan(0);
});
test('rappel quotidien : un fichier de calendrier à l\'heure choisie', async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(navigator, { canShare: () => true, share: async (d: ShareData) => { (window as any).__ics = { name: d.files![0].name, text: await d.files![0].text() }; } });
  });
  await page.goto('/#/reglages');
  await page.locator('.time-input').fill('07:30');
  await page.getByRole('button', { name: /Créer le rappel/ }).click();
  await expect(page.getByText(/Fichier de rappel créé/)).toBeVisible();
  const ics = await page.evaluate(() => (window as any).__ics);
  expect(ics.name).toBe('rappel-tora-ia.ics');
  expect(ics.text).toMatch(/DTSTART:\d{8}T073000/);
});
