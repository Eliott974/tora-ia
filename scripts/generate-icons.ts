// Génère les icônes PNG et les écrans de lancement iPhone à partir de public/favicon.svg.
// À relancer seulement si le dessin de l'icône change : `npm run icons`.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const svg = readFileSync(join(root, 'public', 'favicon.svg'), 'utf8');
const head = svg.replace(/<rect[^>]*\/>/, ''); // la tête seule, sans le fond noir
const outDir = join(root, 'public', 'icons');
mkdirSync(outDir, { recursive: true });

// Tailles d'écran des iPhone (points CSS × densité), en portrait.
const DEVICES: [number, number, number][] = [
  [440, 956, 3], [402, 874, 3], [430, 932, 3], [393, 852, 3], [428, 926, 3],
  [390, 844, 3], [375, 812, 3], [360, 780, 3], [414, 896, 2], [414, 896, 3], [375, 667, 2], [320, 568, 2],
];

const browser = await chromium.launch();

async function shot(html: string, w: number, h: number, dpr: number, file: string) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  await p.setContent(`<!doctype html><html><body style="margin:0">${html}</body></html>`);
  await p.screenshot({ path: join(outDir, file), omitBackground: false });
  await p.close();
}

const icon = (size: number, pad = 0, bg = '#1A1A1A') =>
  `<div style="width:${size}px;height:${size}px;background:${bg};display:grid;place-items:center">
     <div style="width:${size - pad * 2}px;height:${size - pad * 2}px">${pad ? head.replace('<svg', '<svg width="100%" height="100%"') : svg.replace('<svg', '<svg width="100%" height="100%"')}</div>
   </div>`;

// Icône iOS : carré plein (iOS arrondit lui-même les coins).
await shot(icon(180, 14), 180, 180, 1, 'apple-touch-icon.png');
await shot(icon(192, 0, 'transparent'), 192, 192, 1, 'icon-192.png');
await shot(icon(512, 0, 'transparent'), 512, 512, 1, 'icon-512.png');
// Icône « maskable » : marge de sécurité de 20 % pour les découpes rondes d'Android.
await shot(icon(512, 100), 512, 512, 1, 'icon-maskable-512.png');

const links: string[] = [];
for (const [w, h, dpr] of DEVICES) {
  const file = `startup-${w * dpr}x${h * dpr}.png`;
  const html = `<div style="width:${w}px;height:${h}px;background:#FFF7EE;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:ui-rounded,-apple-system,sans-serif">
      <div style="width:${Math.round(w * 0.42)}px;height:${Math.round(w * 0.42)}px">${head.replace('<svg', '<svg width="100%" height="100%"')}</div>
      <div style="margin-top:18px;font-size:${Math.round(w * 0.085)}px;font-weight:800;color:#1A1A1A">Tora <span style="color:#E86A00">IA</span></div>
    </div>`;
  await shot(html, w, h, dpr, file);
  links.push(
    `<link rel="apple-touch-startup-image" href="./icons/${file}" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait)" />`,
  );
}
await browser.close();

const indexPath = join(root, 'index.html');
const index = readFileSync(indexPath, 'utf8').replace(
  /<!--STARTUP_IMAGES-->[\s\S]*?(?=\n  <\/head>)|<!--STARTUP_IMAGES-->/,
  '<!--STARTUP_IMAGES-->\n    ' + links.join('\n    '),
);
writeFileSync(indexPath, index);
console.log(`Icônes et ${DEVICES.length} écrans de lancement générés.`);
