import { describe, it, expect } from 'vitest';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkContent } from '../scripts/content-check';

const ROOT = join(process.cwd(), 'content');

describe('contenu réel', () => {
  it('ne contient aucune erreur', () => {
    const r = checkContent(ROOT);
    expect(r.errors).toEqual([]);
    expect(r.stats.levels).toBeGreaterThan(0);
  });
});

// Chaque cas abîme une copie du contenu et vérifie que le contrôleur le détecte.
function withBroken(mutate: (level: any) => void): string[] {
  const dir = mkdtempSync(join(tmpdir(), 'tora-content-'));
  try {
    cpSync(ROOT, dir, { recursive: true });
    const f = join(dir, 'monde-01', 'niveau-01.json');
    const level = JSON.parse(readFileSync(f, 'utf8'));
    mutate(level);
    writeFileSync(f, JSON.stringify(level));
    return checkContent(dir).errors;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const qcm = (l: any) => l.exercises.find((e: any) => e.type === 'qcm' && !e.multiple);

describe('le contrôleur détecte les défauts', () => {
  it('QCM sans bonne réponse', () => {
    expect(withBroken((l) => qcm(l).options.forEach((o: any) => (o.correct = false))).join()).toMatch(/0 bonne/);
  });
  it('QCM unique avec deux bonnes réponses', () => {
    expect(withBroken((l) => qcm(l).options.forEach((o: any) => (o.correct = true))).join()).toMatch(/bonne\(s\) réponse|toutes les options/);
  });
  it('question en double', () => {
    expect(withBroken((l) => (l.exercises[1].statement = l.exercises[0].question, l.exercises[1].type = 'qcm', Object.assign(l.exercises[1], { question: l.exercises[0].question, multiple: false, options: l.exercises[0].options }), delete l.exercises[1].statement, delete l.exercises[1].answer, delete l.exercises[1].justifications)).join()).toMatch(/double/);
  });
  it('identifiant en double', () => {
    expect(withBroken((l) => (l.exercises[1].id = l.exercises[0].id)).join()).toMatch(/id en double/);
  });
  it('explication trop courte', () => {
    expect(withBroken((l) => (l.exercises[0].explanation = 'Trop court.')).join()).toMatch(/explanation/);
  });
  it('fait daté sans source', () => {
    expect(withBroken((l) => (l.exercises[0].volatile = true)).join()).toMatch(/volatile/);
  });
  it('cas pratique sans retour sur chaque choix', () => {
    expect(withBroken((l) => delete l.exercises.find((e: any) => e.type === 'cas').options[1].feedback).length).toBeGreaterThan(0);
  });
  it('champ inconnu', () => {
    expect(withBroken((l) => (l.exercises[0].bonus = 1)).join()).toMatch(/champ inconnu/);
  });
  it('trop peu d\'exercices', () => {
    expect(withBroken((l) => (l.exercises = l.exercises.slice(0, 5))).join()).toMatch(/exercises|exercices/);
  });
  it('titre différent du plan', () => {
    expect(withBroken((l) => (l.title = 'Autre titre')).join()).toMatch(/titre/);
  });
  it('options en double', () => {
    expect(withBroken((l) => (qcm(l).options[1].text = qcm(l).options[2].text)).join()).toMatch(/options en double/);
  });
});
