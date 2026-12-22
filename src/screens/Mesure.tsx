// Développement uniquement (#/mesure) : affiche tour à tour chaque cours et chaque exercice, dans tous ses états,
// et vérifie que rien n'est coupé et que les réponses tiennent sur une seule page.
// Utilisé par tests/e2e/pages.spec.ts ; le résultat est dans window.__mesure.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Exercise, Level } from '../lib/types';
import { emptyAnswer, type Answer } from '../lib/grade';
import { BUILT_LEVELS, loadLevel } from '../lib/content';
import { Pager, type PagerHandle } from '../components/Pager';
import { Icon } from '../components/Icon';
import { Body, Feedback } from './ExerciseView';
import { LessonPages } from './LevelScreen';

export interface MesureRow { id: string; kind: string; type: string; pages: number; clipped: string | null; split: boolean }
const KINDS = ['question', 'repondu', 'juste', 'faux', 'revue-juste', 'revue-faux'] as const;
type Kind = (typeof KINDS)[number];
type Job = { id: string; kind: 'cours'; level: Level } | { id: string; kind: Kind; ex: Exercise };

function answered(ex: Exercise, right: boolean): Answer {
  switch (ex.type) {
    case 'vrai-faux':
      return { kind: 'vf', value: right ? ex.answer : !ex.answer, justification: ex.justifications.find((j) => j.correct === right)!.id };
    case 'ordre': {
      const ids = ex.items.map((i) => i.id);
      return { kind: 'order', ids: right ? ids : ids.reverse() };
    }
    case 'relier': {
      const ids = ex.pairs.map((p) => p.id);
      return { kind: 'match', pairs: Object.fromEntries(ids.map((id, i) => [id, right ? id : ids[(i + 1) % ids.length]])) };
    }
    case 'trous':
      return { kind: 'blanks', values: Object.fromEntries(ex.blanks.map((b) => [b.id, right ? b.answer : b.options.find((o) => o !== b.answer)!])) };
    case 'erreur':
      return { kind: 'lines', selected: ex.lines.filter((l) => l.error === right).slice(0, right ? 9 : 1).map((l) => l.id) };
    default:
      return { kind: 'choice', selected: ex.options.filter((o) => o.correct === right).slice(0, right ? 9 : 1).map((o) => o.id) };
  }
}

function clippedIn(root: Element): string | null {
  const view = root.querySelector('.pager__view')!.getBoundingClientRect();
  const track = root.querySelector('.pager__track')!;
  const left = track.getBoundingClientRect().left;
  const width = track.clientWidth;
  if (root.querySelector('.pager')!.getBoundingClientRect().bottom > window.innerHeight + 1) return 'le pied sort de l\'écran';
  if (view.height < 120) return `zone de lecture trop petite (${Math.round(view.height)} px)`;
  for (const el of track.querySelectorAll('p, li, button, h1, h2, h3, strong, code, pre, figcaption, span:not(.sr-only)')) {
    for (const r of el.getClientRects()) {
      if (!r.width || el.closest('.sr-only')) continue;
      const x = ((r.left - left + 1) % (width + 32)) - 1; // tolère les arrondis (401,9999 au lieu de 402)
      if (r.bottom > view.bottom + 2 || r.top < view.top - 2 || x + r.width > width + 2) {
        const f = (n: number) => n.toFixed(3);
        return `x=${f(r.left - left)} (page tous les ${width + 32}) largeur=${f(r.width)}/${width} haut=${f(r.top)} bas=${f(r.bottom)} zone=${f(view.top)}-${f(view.bottom)} ${(el.textContent ?? '').slice(0, 30)}`;
      }
    }
  }
  return null;
}

/** Vrai si les réponses d'une même question sont réparties sur plusieurs pages. */
function splitIn(root: Element): boolean {
  const track = root.querySelector('.pager__track')!;
  const left = track.getBoundingClientRect().left;
  return [...track.querySelectorAll('.choices, .match__col, .order-seq')].some((g) => {
    const cols = new Set([...g.children].map((c) => Math.floor((c.getClientRects()[0].left - left + 1) / (track.clientWidth + 32))));
    return cols.size > 1;
  });
}

export function Mesure() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [i, setI] = useState(0);
  const rows = useRef<MesureRow[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const only = params.get('mondes')?.split(',');
    void Promise.all([...BUILT_LEVELS].sort().filter((id) => !only || only.includes(String(Number(id.slice(1, 3))))).map(loadLevel)).then((ls) => {
      if (params.has('texte')) document.documentElement.dataset.text = params.get('texte')!;
      setJobs(ls.flatMap((level): Job[] => [
        { id: level!.id, kind: 'cours', level: level! },
        ...level!.exercises.flatMap((ex): Job[] => KINDS.map((kind) => ({ id: ex.id, kind, ex }))),
      ]));
    });
  }, []);
  const job = jobs[i];
  useLayoutEffect(() => {
    if (!job || !root.current) return;
    const t = setTimeout(() => {
      const track = root.current!.querySelector('.pager__track')!;
      const count = () => Math.round((track.scrollWidth + 32) / (track.clientWidth + 32));
      const pages = count();
      let clipped = clippedIn(root.current!);
      const split = splitIn(root.current!);
      const step = () => {
        // Va jusqu'à la dernière page : le nombre de pages et la hauteur du pied ne doivent pas changer en route.
        const next = [...root.current!.querySelectorAll<HTMLButtonElement>('.pager__footer .btn--block')].find((b) => b.textContent!.trim() === 'Suite');
        const foot = root.current!.querySelector('.pager__footer')!.getBoundingClientRect().height;
        for (const b of root.current!.querySelectorAll('.pager__footer .btn')) if (b.scrollWidth > b.clientWidth + 1) clipped ??= `bouton trop long : ${b.textContent}`;
        if (next && turns++ < 12) {
          next.click();
          setTimeout(() => {
            if (count() !== pages) clipped ??= `le nombre de pages change en route (${pages} puis ${count()})`;
            if (root.current!.querySelector('.pager__footer')!.getBoundingClientRect().height !== foot) clipped ??= 'la hauteur du pied change';
            step();
          }, 0);
          return;
        }
        if (turns !== pages - 1) clipped ??= `arrêt à la page ${turns + 1} sur ${pages}`;
        clipped ??= clippedIn(root.current!);
        rows.current.push({ id: job.id, kind: job.kind, type: job.kind === 'cours' ? 'cours' : job.ex.type, pages, clipped, split });
        advance();
      };
      // Vrai ou faux déjà rempli : l'appli s'ouvre directement sur la page des justifications.
      const dots = [...root.current!.querySelectorAll('.pager__dots i')];
      let turns = Math.max(0, dots.findIndex((d) => d.classList.contains('is-on')));
      const advance = () => {
      if (i + 1 < jobs.length) setI(i + 1);
      else {
        (window as unknown as { __mesure: MesureRow[] }).__mesure = rows.current;
        setDone(true);
      }
      };
      step();
    }, 0);
    return () => clearTimeout(t);
  }, [job]);
  if (!job) return <p>Préparation…</p>;
  if (done) {
    // Résumé lisible à l'œil, pour l'iPhone simulé.
    const r = rows.current;
    const bad = r.filter((x) => x.clipped);
    const n = (k: number) => r.filter((x) => x.pages === k).length;
    return (
      <div>
        <h1>{r.length} écrans, {bad.length} coupés</h1>
        <p>1 page : {n(1)} · 2 : {n(2)} · 3 : {n(3)} · 4 et plus : {r.filter((x) => x.pages > 3).length} · réponses séparées : {r.filter((x) => x.split).length}</p>
        <p>Écran {innerWidth}×{innerHeight}</p>
        {bad.slice(0, 8).map((x) => <p key={x.id + x.kind}>{x.id} {x.kind} : {x.clipped}</p>)}
      </div>
    );
  }
  // Sans animation : mesurer pendant un glissement donnerait des positions fausses.
  return <div ref={root} class="play" key={i}><style>{'.pager__track, .pager__track * { transition: none !important; animation: none !important; }'}</style>{job.kind === 'cours' ? <LessonPages level={job.level} onStart={() => {}} /> : <OneExercise job={job} />}</div>;
}

function OneExercise({ job }: { job: Extract<Job, { ex: Exercise }> }) {
  const { ex, kind } = job;
  const [answer, setAnswer] = useState<Answer>(() => (kind === 'question' ? emptyAnswer(ex) : answered(ex, !kind.endsWith('faux'))));
  const [dock, setDock] = useState<HTMLDivElement | null>(null);
  const pager = useRef<PagerHandle>(null);
  const fb = kind === 'juste' || kind === 'faux';
  const checked = kind.startsWith('revue');
  return (
    <>
      <div class="play__top"><button class="icon-btn" /></div>
      <div class="play__meta"><span>Question 1 / 11</span><span class="chip">{ex.type}</span></div>
      <div class={`exercise ${fb ? 'feedback' : ''} ${kind === 'faux' ? 'feedback--ko' : 'feedback--ok'}`}>
        {fb && <div class="feedback__head"><h2>{kind === 'faux' ? 'Pas tout à fait' : 'Bonne réponse !'}</h2></div>}
        <Pager handle={pager} dockRef={setDock} footer={(p) => <button class="btn btn--block" onClick={p.next}>{p.last ? (checked ? "Voir l'explication" : fb ? 'Mon résultat' : 'Vérifier') : 'Suite'} {!p.last && <Icon name="arrow" />}</button>}>
          {fb ? <Feedback ex={ex} answer={answer} correct={kind === 'juste'} />
            : <Body ex={ex} answer={answer} setAnswer={setAnswer} checked={checked} pager={pager} dock={dock} seed={ex.id} />}
        </Pager>
      </div>
    </>
  );
}
