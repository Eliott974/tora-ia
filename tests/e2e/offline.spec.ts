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

async function answerCurrent(page: Page) {
  const vf = page.getByRole('radio', { name: 'Vrai', exact: true });
  if (await vf.count()) {
    await vf.click();
    await page.getByRole('radiogroup', { name: 'Justification' }).getByRole('radio').first().click();
  } else {
    await page.getByRole('group', { name: 'Réponses possibles' }).or(page.getByRole('radiogroup', { name: 'Réponses possibles' }))
      .locator('button').first().click();
  }
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /Bonne réponse|Pas tout à fait/ })).toBeVisible();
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
  for (let i = 0; i < 11; i++) {
    await answerCurrent(page);
    await page.getByRole('button', { name: /Continuer|Voir mon résultat/ }).click();
  }
  await expect(page.getByRole('heading', { level: 1, name: /Niveau terminé/ })).toBeVisible();
  await page.getByRole('button', { name: 'Continuer' }).click();

  // 4) La progression est conservée après rechargement, toujours hors ligne.
  await page.waitForTimeout(400);
  await page.reload();
  await expect(page.getByRole('button', { name: /Monde 1, niveau 1 : Ce qu'est un LLM, (terminé|parfait)/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Monde 1, niveau 2 : Tokens et tokenisation, disponible/ })).toBeVisible();

  // 5) Les autres écrans marchent aussi hors ligne.
  await page.getByRole('link', { name: 'Réglages' }).click();
  await expect(page.getByRole('heading', { name: 'Réglages' })).toBeVisible();
  await page.getByRole('link', { name: 'Profil' }).click();
  await expect(page.getByText('niveaux terminés')).toBeVisible();

  expect(external, 'requêtes vers un autre site').toEqual([]);
});

test('une nouvelle version publiée est proposée puis appliquée sans perdre la progression', async ({ browser }) => {
  // Mini-serveur sur une copie de dist/, pour pouvoir « publier » une nouvelle version en cours de test.
  const dir = mkdtempSync(join(tmpdir(), 'tora-dist-'));
  cpSync(DIST, dir, { recursive: true });
  const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
    '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png' };
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url!, 'http://x').pathname);
    if (path.endsWith('/')) path += 'index.html';
    try {
      const body = readFileSync(join(dir, path));
      res.writeHead(200, { 'Content-Type': types[extname(path)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>((r) => server.listen(0, r));
  const base = `http://localhost:${(server.address() as AddressInfo).port}/`;
  const context = await browser.newContext({ serviceWorkers: 'allow' });
  const page = await context.newPage();
  try {
    await page.goto(base);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

    // Un peu de progression avant la mise à jour.
    await page.getByRole('button', { name: /Monde 1, niveau 1 : Ce qu'est un LLM/ }).click();
    await page.getByRole('button', { name: /C'est parti/ }).click();
    for (let i = 0; i < 11; i++) {
      await answerCurrent(page);
      await page.getByRole('button', { name: /Continuer|Voir mon résultat/ }).click();
    }
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page.waitForTimeout(400);

    // « Publication » d'une nouvelle version.
    const sw = join(dir, 'sw.js');
    writeFileSync(sw, readFileSync(sw, 'utf8').replace(/const VERSION = '[^']+'/, "const VERSION = 'nouvelle-version'"));
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update());
    await expect(page.getByText('Une nouvelle version de Tora est prête.')).toBeVisible({ timeout: 15_000 });
    await Promise.all([
      page.waitForEvent('framenavigated'),
      page.getByRole('button', { name: 'Mettre à jour', exact: true }).click(),
    ]);
    await page.waitForLoadState('load');
    await expect
      .poll(() => page.evaluate(async () => (await caches.keys()).join()).catch(() => ''), { timeout: 15_000 })
      .toBe('tora-ia-nouvelle-version');
    await expect(page.getByText('Une nouvelle version de Tora est prête.')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Monde 1, niveau 1 : Ce qu'est un LLM, (terminé|parfait)/ })).toBeVisible();
  } finally {
    await context.close();
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
