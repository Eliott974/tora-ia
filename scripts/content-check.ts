// Vérification complète du contenu pédagogique : schéma JSON + règles de qualité.
// Utilisé par `npm run validate` et par les tests automatiques.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import Ajv from 'ajv';

export interface CheckResult {
  errors: string[];
  warnings: string[];
  stats: { levels: number; exercises: number; byType: Record<string, number>; byWorld: Record<number, number> };
}

const ALLOWED_KEYS: Record<string, string[]> = {
  qcm: ['question', 'multiple', 'options'],
  'vrai-faux': ['statement', 'answer', 'justifications'],
  ordre: ['question', 'items'],
  relier: ['question', 'pairs'],
  trous: ['question', 'text', 'blanks'],
  erreur: ['question', 'artifactKind', 'lines'],
  comparaison: ['question', 'a', 'b', 'options'],
  cas: ['scenario', 'question', 'options'],
  diagnostic: ['question', 'artifact', 'options'],
  estimation: ['question', 'options'],
};
const COMMON_KEYS = ['id', 'type', 'difficulty', 'tags', 'explanation', 'trap', 'volatile', 'source', 'verifiedAt'];
const PRACTICAL_TYPES = new Set(['cas', 'diagnostic', 'comparaison']);
// Types que le moteur sait afficher. À compléter quand un nouveau type devient jouable.
export const PLAYABLE_TYPES = new Set(['qcm', 'vrai-faux', 'ordre', 'relier', 'trous', 'erreur', 'cas', 'diagnostic', 'comparaison', 'estimation']);
// Biais de longueur : la bonne réponse ne doit pas être presque toujours la plus longue.
const LENGTH_BIAS_MAX = 0.5;
// Mêmes biais, mesurés par monde (trop peu de cas par niveau) : justifications des vrai-faux, et réponse « A » ou « B ».
const WORLD_BIAS_MAX = 0.7;
const WORLD_BIAS_MIN_CASES = 6;
const SINGLE_CHOICE = new Set(['cas', 'diagnostic', 'comparaison']);

export function normalize(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

function mainText(ex: any): string {
  return [ex.scenario, ex.question, ex.statement, ex.text].filter(Boolean).join(' ');
}

function countCorrect(list: { correct: boolean }[]): number {
  return list.filter((o) => o.correct).length;
}

function uniq<T>(arr: T[]): boolean {
  return new Set(arr).size === arr.length;
}

export function checkContent(root: string): CheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const stats: CheckResult['stats'] = { levels: 0, exercises: 0, byType: {}, byWorld: {} };

  const schema = JSON.parse(readFileSync(join(root, 'schema.json'), 'utf8'));
  const ajv = new Ajv({ allErrors: true, strict: false });
  const validate = ajv.compile(schema);
  const worlds = JSON.parse(readFileSync(join(root, 'mondes.json'), 'utf8')).worlds as {
    number: number; title: string; levels: string[]; color: string;
  }[];

  if (worlds.length !== 10) errors.push(`mondes.json doit contenir 10 mondes (trouvé ${worlds.length})`);
  worlds.forEach((w, i) => {
    if (w.number !== i + 1) errors.push(`mondes.json : le monde en position ${i + 1} a le numéro ${w.number}`);
    if (w.levels.length < 10 || w.levels.length > 12) errors.push(`Monde ${w.number} : ${w.levels.length} niveaux (attendu 10 à 12)`);
    if (!/^#[0-9A-Fa-f]{6}$/.test(w.color)) errors.push(`Monde ${w.number} : couleur invalide`);
  });

  const seenExerciseIds = new Set<string>();
  const seenTexts = new Map<string, string>();
  const practicalByWorld: Record<number, { practical: number; total: number }> = {};

  const justif: Record<number, { longest: number; total: number }> = {};
  const abAnswers: Record<number, { A: number; B: number }> = {};

  for (const w of worlds) {
    const dir = join(root, `monde-${String(w.number).padStart(2, '0')}`);
    if (!existsSync(dir)) continue;
    const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
    for (const file of files) {
      const where = `monde-${String(w.number).padStart(2, '0')}/${file}`;
      let level: any;
      try {
        level = JSON.parse(readFileSync(join(dir, file), 'utf8'));
      } catch (e) {
        errors.push(`${where} : JSON illisible (${(e as Error).message})`);
        continue;
      }
      if (!validate(level as object)) {
        for (const err of validate.errors ?? []) {
          // oneOf produit beaucoup de bruit : on ne garde que les erreurs utiles.
          if (err.keyword === 'oneOf' || err.keyword === 'const') continue;
          errors.push(`${where} : schéma ${err.instancePath || '/'} ${err.message}`);
        }
        continue;
      }
      stats.levels++;
      const m = /^niveau-(\d{2})\.json$/.exec(file);
      const num = m ? Number(m[1]) : -1;
      const expectedId = `m${String(w.number).padStart(2, '0')}-n${String(num).padStart(2, '0')}`;
      if (level.id !== expectedId) errors.push(`${where} : id "${level.id}" attendu "${expectedId}"`);
      if (level.world !== w.number || level.number !== num) errors.push(`${where} : world/number incohérents avec le nom du fichier`);
      if (w.levels[num - 1] !== level.title) errors.push(`${where} : titre "${level.title}" différent de mondes.json ("${w.levels[num - 1]}")`);
      const isLast = num === w.levels.length;
      if (level.boss !== isLast) errors.push(`${where} : boss doit valoir ${isLast}`);
      const n = level.exercises.length;
      if (level.boss && (n < 12 || n > 15)) errors.push(`${where} : un boss doit avoir 12 à 15 exercices (trouvé ${n})`);
      if (!level.boss && (n < 8 || n > 12)) errors.push(`${where} : un niveau doit avoir 8 à 12 exercices (trouvé ${n})`);

      const typesInLevel = new Set<string>();
      let singles = 0;
      let longestIsCorrect = 0;
      level.exercises.forEach((ex: any, idx: number) => {
        const at = `${where} exercice ${idx + 1} (${ex.id})`;
        stats.exercises++;
        stats.byType[ex.type] = (stats.byType[ex.type] ?? 0) + 1;
        stats.byWorld[w.number] = (stats.byWorld[w.number] ?? 0) + 1;
        typesInLevel.add(ex.type);
        if (!PLAYABLE_TYPES.has(ex.type)) errors.push(`${at} : le type « ${ex.type} » n'est pas encore jouable dans l'appli`);
        if (SINGLE_CHOICE.has(ex.type) || (ex.type === 'qcm' && !ex.multiple)) {
          const lens = ex.options.map((o: any) => o.text.length);
          const good = ex.options.find((o: any) => o.correct)?.text.length ?? 0;
          singles++;
          if (lens.filter((l: number) => l >= good).length === 1) longestIsCorrect++;
        }
        if (ex.type === 'vrai-faux') {
          const j = (justif[w.number] ??= { longest: 0, total: 0 });
          const good = ex.justifications.find((o: any) => o.correct)?.text.length ?? 0;
          j.total++;
          if (ex.justifications.filter((o: any) => o.text.length >= good).length === 1) j.longest++;
        }
        if (ex.type === 'comparaison') {
          const letter = /^([AB])\b/.exec(ex.options.find((o: any) => o.correct)?.text ?? '')?.[1] as 'A' | 'B' | undefined;
          if (letter) (abAnswers[w.number] ??= { A: 0, B: 0 })[letter]++;
        }
        const pw = (practicalByWorld[w.number] ??= { practical: 0, total: 0 });
        pw.total++;
        if (PRACTICAL_TYPES.has(ex.type)) pw.practical++;

        if (!ex.id.startsWith(level.id + '-')) errors.push(`${at} : l'id doit commencer par ${level.id}-`);
        if (seenExerciseIds.has(ex.id)) errors.push(`${at} : id en double`);
        seenExerciseIds.add(ex.id);

        const allowed = new Set([...COMMON_KEYS, ...(ALLOWED_KEYS[ex.type] ?? [])]);
        for (const k of Object.keys(ex)) if (!allowed.has(k)) errors.push(`${at} : champ inconnu "${k}" pour le type ${ex.type}`);

        if (ex.volatile && (!ex.source || !ex.verifiedAt)) errors.push(`${at} : un fait "volatile" exige source et verifiedAt`);
        if (!ex.volatile && (ex.source || ex.verifiedAt)) warnings.push(`${at} : source/verifiedAt renseignés mais volatile=false`);

        const key = normalize(mainText(ex));
        if (key.length < 15) errors.push(`${at} : énoncé trop court`);
        const prev = seenTexts.get(key);
        if (prev) errors.push(`${at} : énoncé en double avec ${prev}`);
        seenTexts.set(key, ex.id);

        if (normalize(ex.explanation) === normalize(ex.trap)) errors.push(`${at} : le piège répète l'explication`);

        switch (ex.type) {
          case 'qcm': {
            const c = countCorrect(ex.options);
            if (!ex.multiple && c !== 1) errors.push(`${at} : QCM à réponse unique avec ${c} bonne(s) réponse(s)`);
            if (ex.multiple && c < 2) errors.push(`${at} : QCM "plusieurs réponses" avec moins de 2 bonnes réponses`);
            if (c === ex.options.length) errors.push(`${at} : toutes les options sont correctes`);
            checkOptions(ex.options, at, errors);
            break;
          }
          case 'vrai-faux':
            if (countCorrect(ex.justifications) !== 1) errors.push(`${at} : il faut exactement une bonne justification`);
            checkOptions(ex.justifications, at, errors);
            break;
          case 'ordre':
            if (!uniq(ex.items.map((i: any) => i.id))) errors.push(`${at} : ids d'éléments en double`);
            if (!uniq(ex.items.map((i: any) => normalize(i.text)))) errors.push(`${at} : éléments en double`);
            break;
          case 'relier':
            if (!uniq(ex.pairs.map((p: any) => p.id))) errors.push(`${at} : ids de paires en double`);
            if (!uniq(ex.pairs.map((p: any) => normalize(p.left)))) errors.push(`${at} : termes en double`);
            if (!uniq(ex.pairs.map((p: any) => normalize(p.right)))) errors.push(`${at} : définitions en double`);
            break;
          case 'trous': {
            const inText = [...ex.text.matchAll(/\{\{([a-z0-9]+)\}\}/g)].map((x: RegExpMatchArray) => x[1]);
            const ids = ex.blanks.map((b: any) => b.id);
            if (!uniq(inText)) errors.push(`${at} : un trou apparaît deux fois dans le texte`);
            if (inText.sort().join() !== [...ids].sort().join()) errors.push(`${at} : les trous du texte ne correspondent pas à "blanks"`);
            for (const b of ex.blanks) {
              if (!b.options.includes(b.answer)) errors.push(`${at} : la réponse du trou ${b.id} n'est pas dans ses options`);
              if (!uniq(b.options.map(normalize))) errors.push(`${at} : options en double dans le trou ${b.id}`);
            }
            break;
          }
          case 'erreur': {
            const errs = ex.lines.filter((l: any) => l.error);
            if (errs.length === 0) errors.push(`${at} : aucune ligne fautive`);
            if (errs.length > 3) errors.push(`${at} : trop de lignes fautives (max 3)`);
            if (errs.some((l: any) => !l.feedback)) errors.push(`${at} : chaque ligne fautive doit avoir un feedback`);
            if (!uniq(ex.lines.map((l: any) => l.id))) errors.push(`${at} : ids de lignes en double`);
            break;
          }
          case 'comparaison':
          case 'cas':
          case 'diagnostic':
          case 'estimation':
            if (countCorrect(ex.options) !== 1) errors.push(`${at} : il faut exactement une bonne réponse`);
            checkOptions(ex.options, at, errors);
            break;
        }
      });
      if (singles >= 4 && longestIsCorrect / singles > LENGTH_BIAS_MAX)
        errors.push(`${where} : biais de longueur, la bonne réponse est la plus longue dans ${longestIsCorrect}/${singles} questions à choix unique (max ${LENGTH_BIAS_MAX * 100} %)`);
      if (typesInLevel.size < 3 && !level.boss) warnings.push(`${where} : seulement ${typesInLevel.size} type(s) d'exercice`);
      if (level.boss && typesInLevel.size < 5) warnings.push(`${where} : boss avec seulement ${typesInLevel.size} types`);
    }
  }

  for (const [world, { practical, total }] of Object.entries(practicalByWorld)) {
    const ratio = practical / total;
    if (Number(world) >= 3 && ratio < 0.3) errors.push(`Monde ${world} : ${(ratio * 100).toFixed(0)} % de cas pratiques (minimum 30 %)`);
  }
  for (const [world, { longest, total }] of Object.entries(justif))
    if (total >= WORLD_BIAS_MIN_CASES && longest / total > WORLD_BIAS_MAX)
      errors.push(`Monde ${world} : la bonne justification est la plus longue dans ${longest}/${total} vrai-faux (max ${WORLD_BIAS_MAX * 100} %)`);
  for (const [world, { A, B }] of Object.entries(abAnswers))
    if (A + B >= WORLD_BIAS_MIN_CASES && Math.max(A, B) / (A + B) > WORLD_BIAS_MAX)
      errors.push(`Monde ${world} : comparaisons déséquilibrées, réponse A ${A} fois et B ${B} fois (max ${WORLD_BIAS_MAX * 100} %)`);
  return { errors, warnings, stats };
}

function checkOptions(opts: { id: string; text: string }[], at: string, errors: string[]): void {
  if (!uniq(opts.map((o) => o.id))) errors.push(`${at} : ids d'options en double`);
  if (!uniq(opts.map((o) => normalize(o.text)))) errors.push(`${at} : options en double`);
}
