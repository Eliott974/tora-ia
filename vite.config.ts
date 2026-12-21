import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

// Après le build : écrit dist/sw.js avec la liste exacte des fichiers à mettre en cache
// et un numéro de version calculé à partir de leur contenu.
function serviceWorker(): Plugin {
  let outDir = 'dist';
  return {
    name: 'tora-service-worker',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    closeBundle() {
      const files: string[] = [];
      const walk = (dir: string) => {
        for (const f of readdirSync(dir)) {
          const p = join(dir, f);
          if (statSync(p).isDirectory()) walk(p);
          else files.push(p);
        }
      };
      walk(outDir);
      const hash = createHash('sha256');
      const assets = files
        .map((p) => relative(outDir, p).split(sep).join('/'))
        .filter((p) => p !== 'sw.js' && !p.endsWith('.map') && !p.startsWith('icons/startup-'))
        .sort();
      for (const a of assets) hash.update(a).update(readFileSync(join(outDir, a)));
      const version = hash.digest('hex').slice(0, 12);
      const list = ['./', ...assets.map((a) => './' + a)];
      const tpl = readFileSync('src/sw-template.js', 'utf8');
      writeFileSync(join(outDir, 'sw.js'), tpl.replace('__VERSION__', version).replace('__ASSETS__', JSON.stringify(list)));
      console.log(`Service worker : ${list.length} fichiers mis en cache, version ${version}`);
    },
  };
}

const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  build: { target: 'es2020', assetsInlineLimit: 0, sourcemap: false },
  plugins: [serviceWorker()],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
} as Parameters<typeof defineConfig>[0]);
