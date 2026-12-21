// Lance la vérification du contenu et affiche un rapport lisible. Code de sortie 1 en cas d'erreur.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { checkContent } from './content-check.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'content');
const { errors, warnings, stats } = checkContent(root);

for (const w of warnings) console.warn('⚠️  ' + w);
for (const e of errors) console.error('❌ ' + e);
console.log(`\nContenu : ${stats.levels} niveaux, ${stats.exercises} exercices.`);
console.log('Par type : ' + Object.entries(stats.byType).map(([t, n]) => `${t}=${n}`).join(', '));
if (errors.length) {
  console.error(`\n${errors.length} erreur(s) dans le contenu.`);
  process.exit(1);
}
console.log('✅ Contenu valide.');
