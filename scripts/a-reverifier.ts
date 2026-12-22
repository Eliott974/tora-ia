// Liste les informations qui vieillissent (modèles, outils, lois…) et la date de leur dernière vérification.
// Usage : npm run perimes            → vérifiées il y a plus de 90 jours
//         npm run perimes -- 30      → plus de 30 jours (0 = toutes)
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'content');
const maxAge = Number(process.argv[2] ?? 90);
if (!Number.isFinite(maxAge) || maxAge < 0) {
  console.error('Indique un nombre de jours, par exemple : npm run perimes -- 30');
  process.exit(1);
}
const limit = Date.now() - maxAge * 86_400_000;

const bySource = new Map<string, { ids: string[]; oldest: string }>();
let total = 0;
for (const dir of readdirSync(root).filter((d) => d.startsWith('monde-')).sort()) {
  for (const file of readdirSync(join(root, dir)).filter((f) => f.endsWith('.json')).sort()) {
    for (const ex of JSON.parse(readFileSync(join(root, dir, file), 'utf8')).exercises) {
      if (!ex.volatile) continue;
      total++;
      if (Date.parse(ex.verifiedAt) > limit) continue;
      const e = bySource.get(ex.source) ?? { ids: [] as string[], oldest: String(ex.verifiedAt) };
      e.ids.push(ex.id);
      if (ex.verifiedAt < e.oldest) e.oldest = ex.verifiedAt;
      bySource.set(ex.source, e);
    }
  }
}
const count = [...bySource.values()].reduce((n, e) => n + e.ids.length, 0);
for (const [source, e] of [...bySource].sort((a, b) => a[1].oldest.localeCompare(b[1].oldest))) {
  console.log(`\n${source}\n  vérifié le ${e.oldest} · ${e.ids.join(', ')}`);
}
console.log(`\n${count} question(s) à revérifier sur ${total} qui vieillissent (vérifiées il y a plus de ${maxAge} jours).`);
