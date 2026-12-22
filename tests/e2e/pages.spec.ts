// Règle du propriétaire : le texte d'un niveau tient toujours dans l'écran, sans défiler, police inchangée.
// On affiche les cours et les exercices de TOUS les mondes, dans tous leurs états, jusqu'à leur dernière page (écran #/mesure, serveur de développement).
import { test, expect } from '@playwright/test';
import type { MesureRow } from '../../src/screens/Mesure';

const SCREENS = [
  { nom: 'iPhone récent', width: 402, height: 778, texte: 1 },
  { nom: 'iPhone SE', width: 375, height: 647, texte: 1 },
  { nom: 'iPhone SE, texte A++', width: 375, height: 647, texte: 3 },
  { nom: 'très petit écran', width: 320, height: 568, texte: 1 },
  { nom: 'très petit écran, texte A++', width: 320, height: 568, texte: 3 },
];
const WORLDS = ['1,2,3', '4,5,6', '7,8', '9,10'];

for (const s of SCREENS) for (const mondes of WORLDS) {
  test(`rien n'est coupé : ${s.nom}, mondes ${mondes}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: s.width, height: s.height }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.goto(`http://localhost:4175/?mondes=${mondes}&texte=${s.texte}#/mesure`);
    await page.waitForFunction(() => !!(window as any).__mesure);
    const rows: MesureRow[] = await page.evaluate(() => (window as any).__mesure);
    expect(await page.evaluate(() => document.documentElement.dataset.text)).toBe(String(s.texte));
    expect(rows.length).toBe(110 / 10 * mondes.split(',').length + 6 * new Set(rows.filter((r) => r.kind === 'question').map((r) => r.id)).size);
    expect(rows.filter((r) => r.clipped)).toEqual([]);
    if (s.texte === 1 && s.width >= 375) expect(Math.max(...rows.filter((r) => r.kind === 'question').map((r) => r.pages))).toBeLessThanOrEqual(3);
    // Sur un iPhone récent, on voit toutes les réponses d'un coup, et une explication tient en 3 pages au plus.
    if (s.nom === 'iPhone récent') {
      expect(rows.filter((r) => r.split)).toEqual([]);
      expect(Math.max(...rows.map((r) => r.pages))).toBeLessThanOrEqual(3);
    }
    await context.close();
  });
}
