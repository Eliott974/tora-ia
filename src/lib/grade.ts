// Correction des réponses. Une réponse est juste uniquement si elle est entièrement juste.
import type { Exercise } from './types';

export type Answer =
  | { kind: 'choice'; selected: string[] }
  | { kind: 'vf'; value: boolean | null; justification: string | null }
  | { kind: 'order'; ids: string[] }
  | { kind: 'match'; pairs: Record<string, string> } // id de gauche → id de la définition choisie
  | { kind: 'blanks'; values: Record<string, string> }
  | { kind: 'lines'; selected: string[] };

const sameSet = (a: string[], b: string[]) => a.length === b.length && new Set(a).size === a.length && a.every((x) => b.includes(x));

export function isComplete(ex: Exercise, ans: Answer): boolean {
  switch (ex.type) {
    case 'vrai-faux':
      return ans.kind === 'vf' && ans.value !== null && ans.justification !== null;
    case 'ordre':
      return ans.kind === 'order' && ans.ids.length === ex.items.length;
    case 'relier':
      return ans.kind === 'match' && ex.pairs.every((p) => typeof ans.pairs[p.id] === 'string');
    case 'trous':
      return ans.kind === 'blanks' && ex.blanks.every((b) => typeof ans.values[b.id] === 'string');
    case 'erreur':
      return ans.kind === 'lines' && ans.selected.length > 0;
    default:
      return ans.kind === 'choice' && ans.selected.length > 0;
  }
}

export function grade(ex: Exercise, ans: Answer): boolean {
  if (!isComplete(ex, ans)) return false;
  switch (ex.type) {
    case 'qcm':
    case 'comparaison':
    case 'cas':
    case 'diagnostic':
    case 'estimation': {
      if (ans.kind !== 'choice') return false;
      const good = ex.options.filter((o) => o.correct).map((o) => o.id);
      return sameSet(ans.selected, good);
    }
    case 'vrai-faux': {
      if (ans.kind !== 'vf') return false;
      const just = ex.justifications.find((j) => j.correct);
      return ans.value === ex.answer && ans.justification === just?.id;
    }
    case 'ordre':
      return ans.kind === 'order' && ans.ids.every((id, i) => id === ex.items[i].id);
    case 'relier':
      return ans.kind === 'match' && ex.pairs.every((p) => ans.pairs[p.id] === p.id);
    case 'trous':
      return ans.kind === 'blanks' && ex.blanks.every((b) => ans.values[b.id] === b.answer);
    case 'erreur': {
      if (ans.kind !== 'lines') return false;
      const bad = ex.lines.filter((l) => l.error).map((l) => l.id);
      return sameSet(ans.selected, bad);
    }
  }
}

export function emptyAnswer(ex: Exercise): Answer {
  switch (ex.type) {
    case 'vrai-faux': return { kind: 'vf', value: null, justification: null };
    case 'ordre': return { kind: 'order', ids: [] };
    case 'relier': return { kind: 'match', pairs: {} };
    case 'trous': return { kind: 'blanks', values: {} };
    case 'erreur': return { kind: 'lines', selected: [] };
    default: return { kind: 'choice', selected: [] };
  }
}
