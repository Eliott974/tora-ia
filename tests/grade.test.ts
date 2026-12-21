import { describe, it, expect } from 'vitest';
import { grade, isComplete, emptyAnswer } from '../src/lib/grade';
import type { Exercise } from '../src/lib/types';

const base = { difficulty: 1, tags: ['t'], explanation: '', trap: '', volatile: false, source: null, verifiedAt: null };
const opts = [{ id: 'a', text: 'A', correct: true }, { id: 'b', text: 'B', correct: false }, { id: 'c', text: 'C', correct: true }];

describe('correction', () => {
  it('QCM à réponse unique', () => {
    const ex = { ...base, id: 'm01-n01-e01', type: 'qcm', question: 'q', multiple: false, options: [opts[0], opts[1]] } as Exercise;
    expect(grade(ex, { kind: 'choice', selected: ['a'] })).toBe(true);
    expect(grade(ex, { kind: 'choice', selected: ['b'] })).toBe(false);
    expect(grade(ex, { kind: 'choice', selected: [] })).toBe(false);
  });

  it('QCM multiple : il faut toutes les bonnes et aucune mauvaise', () => {
    const ex = { ...base, id: 'm01-n01-e01', type: 'qcm', question: 'q', multiple: true, options: opts } as Exercise;
    expect(grade(ex, { kind: 'choice', selected: ['a', 'c'] })).toBe(true);
    expect(grade(ex, { kind: 'choice', selected: ['c', 'a'] })).toBe(true);
    expect(grade(ex, { kind: 'choice', selected: ['a'] })).toBe(false);
    expect(grade(ex, { kind: 'choice', selected: ['a', 'b', 'c'] })).toBe(false);
    expect(grade(ex, { kind: 'choice', selected: ['a', 'a'] })).toBe(false);
  });

  it('vrai-faux : la valeur ET la justification doivent être justes', () => {
    const ex = { ...base, id: 'm01-n01-e01', type: 'vrai-faux', statement: 's', answer: false,
      justifications: [{ id: 'a', text: 'x', correct: true }, { id: 'b', text: 'y', correct: false }] } as Exercise;
    expect(isComplete(ex, { kind: 'vf', value: false, justification: null })).toBe(false);
    expect(grade(ex, { kind: 'vf', value: false, justification: 'a' })).toBe(true);
    expect(grade(ex, { kind: 'vf', value: true, justification: 'a' })).toBe(false);
    expect(grade(ex, { kind: 'vf', value: false, justification: 'b' })).toBe(false);
  });

  it('ordre', () => {
    const ex = { ...base, id: 'm01-n01-e01', type: 'ordre', question: 'q', items: [{ id: 'a', text: '1' }, { id: 'b', text: '2' }, { id: 'c', text: '3' }] } as Exercise;
    expect(grade(ex, { kind: 'order', ids: ['a', 'b', 'c'] })).toBe(true);
    expect(grade(ex, { kind: 'order', ids: ['b', 'a', 'c'] })).toBe(false);
    expect(grade(ex, { kind: 'order', ids: ['a', 'b'] })).toBe(false);
  });

  it('relier', () => {
    const ex = { ...base, id: 'm01-n01-e01', type: 'relier', question: 'q', pairs: [{ id: 'a', left: 'x', right: 'X' }, { id: 'b', left: 'y', right: 'Y' }] } as Exercise;
    expect(grade(ex, { kind: 'match', pairs: { a: 'a', b: 'b' } })).toBe(true);
    expect(grade(ex, { kind: 'match', pairs: { a: 'b', b: 'a' } })).toBe(false);
    expect(grade(ex, { kind: 'match', pairs: { a: 'a' } })).toBe(false);
  });

  it('texte à trous', () => {
    const ex = { ...base, id: 'm01-n01-e01', type: 'trous', question: 'q', text: '{{a}} et {{b}}',
      blanks: [{ id: 'a', options: ['x', 'y'], answer: 'x' }, { id: 'b', options: ['z', 'w'], answer: 'w' }] } as Exercise;
    expect(grade(ex, { kind: 'blanks', values: { a: 'x', b: 'w' } })).toBe(true);
    expect(grade(ex, { kind: 'blanks', values: { a: 'x', b: 'z' } })).toBe(false);
  });

  it("repère l'erreur", () => {
    const ex = { ...base, id: 'm01-n01-e01', type: 'erreur', question: 'q', artifactKind: 'prompt',
      lines: [{ id: 'a', text: '1', error: false }, { id: 'b', text: '2', error: true }, { id: 'c', text: '3', error: false }] } as Exercise;
    expect(grade(ex, { kind: 'lines', selected: ['b'] })).toBe(true);
    expect(grade(ex, { kind: 'lines', selected: ['b', 'c'] })).toBe(false);
  });

  it('une réponse vide adaptée existe pour chaque type', () => {
    expect(emptyAnswer({ type: 'cas' } as Exercise).kind).toBe('choice');
    expect(emptyAnswer({ type: 'relier' } as Exercise).kind).toBe('match');
  });
});
