import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { RefObject } from 'preact';
import type { Choice, Exercise, VraiFauxEx } from '../lib/types';
import { emptyAnswer, grade, isComplete, type Answer } from '../lib/grade';
import { seededRng, shuffle } from '../lib/random';
import { typo } from '../lib/typo';
import { RichText } from '../components/RichText';
import { Icon } from '../components/Icon';
import { Pager, type PagerHandle } from '../components/Pager';
import { ErreurBody, ErreurDetails, OrdreBody, OrdreDetails, RelierBody, RelierDetails, TrousBody, TrousDetails } from './exercises/MoreTypes';

export const TYPE_LABEL: Record<Exercise['type'], string> = {
  qcm: 'QCM', 'vrai-faux': 'Vrai ou faux', ordre: "Remets dans l'ordre", relier: 'Relie les paires', trous: 'Texte à trous',
  erreur: "Repère l'erreur", comparaison: 'Comparaison', cas: 'Cas pratique', diagnostic: 'Diagnostic', estimation: 'Estimation',
};

const LETTERS = 'ABCDEF';
const DIGITS = '123456';

interface Props {
  exercise: Exercise;
  onAnswered: (ex: Exercise, correct: boolean) => void;
  onNext: () => void;
  isLast: boolean;
}

export function ExerciseView({ exercise: ex, onAnswered, onNext, isLast }: Props) {
  const [answer, setAnswer] = useState<Answer>(() => emptyAnswer(ex));
  const [checked, setChecked] = useState(false);
  const [correct, setCorrect] = useState(false);
  const [review, setReview] = useState(false); // après correction : revoir la question et ses réponses
  const [dock, setDock] = useState<HTMLDivElement | null>(null);
  const pager = useRef<PagerHandle>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const reviewRef = useRef<HTMLDivElement>(null);
  // Même mélange quand on revoit la question après la correction.
  const [seed] = useState(() => String(Math.random()));

  const check = () => {
    if (!isComplete(ex, answer) || checked) return;
    const ok = grade(ex, answer);
    setCorrect(ok);
    setChecked(true);
    onAnswered(ex, ok);
  };

  // La protection contre la double tape (« Vérifier » puis « Suite » au même endroit) est dans Pager.
  useEffect(() => {
    if (checked) (review ? reviewRef : titleRef).current?.focus({ preventScroll: true });
  }, [checked, review]);

  const multiple = ex.type === 'qcm' && ex.multiple;

  if (!checked || review) {
    return (
      <div class={`exercise exercise--${ex.type}`} ref={reviewRef} tabIndex={-1}>
        <Pager
          key="question"
          handle={pager}
          dockRef={setDock}
          footer={(p) =>
            checked ? (
              <button class="btn btn--primary btn--block" onClick={() => setReview(false)}>Voir l'explication</button>
            ) : !p.last && !(isComplete(ex, answer) && p.seenAll) ? (
              <button class="btn btn--primary btn--block" onClick={p.next}>Suite <Icon name="arrow" /></button>
            ) : (
              <button class="btn btn--primary btn--block" disabled={!isComplete(ex, answer)} onClick={check}>Vérifier</button>
            )
          }
        >
          <Body ex={ex} answer={answer} setAnswer={setAnswer} checked={checked} pager={pager} dock={dock} seed={seed} />
        </Pager>
      </div>
    );
  }

  return (
    <div class={`exercise exercise--${ex.type} feedback ${correct ? 'feedback--ok' : 'feedback--ko'}`}>
      <div class="feedback__head">
        <Icon name={correct ? 'check' : 'close'} size={26} />
        <h2 ref={titleRef} tabIndex={-1}>{correct ? 'Bonne réponse !' : multiple ? 'Pas tout à fait : il fallait toutes les bonnes réponses' : 'Pas tout à fait'}</h2>
      </div>
      <Pager
        key="feedback"
        left={() => <button class="link-btn" onClick={() => setReview(true)} aria-label="Revoir la question">Revoir<span class="wide"> la question</span></button>}
        right={(p) => !p.last && <button class="link-btn" onClick={onNext}>Passer</button>}
        footer={(p) =>
          p.last ? (
            <button class={`btn btn--block ${correct ? 'btn--success' : 'btn--primary'}`} onClick={onNext}>
              {isLast ? 'Mon résultat' : 'Continuer'} <Icon name="arrow" />
            </button>
          ) : (
            <button class={`btn btn--block ${correct ? 'btn--success' : 'btn--primary'}`} onClick={p.next}>Suite <Icon name="arrow" /></button>
          )
        }
      >
        <Feedback ex={ex} answer={answer} correct={correct} />
      </Pager>
    </div>
  );
}

/** Explication complète : la réponse, le pourquoi, les autres choix, le piège. */
export function Feedback({ ex, answer, correct }: { ex: Exercise; answer: Answer; correct: boolean }) {
  return (
    <>
      <Details ex={ex} answer={answer} correct={correct} />
      <div class="feedback__block">
        <h3>Pourquoi</h3>
        <RichText text={ex.explanation} />
      </div>
      <OtherChoices ex={ex} answer={answer} />
      <div class="feedback__trap">
        <h3><Icon name="shield" size={20} /> Piège à retenir</h3>
        <RichText text={ex.trap} />
        {ex.volatile && ex.verifiedAt && (
          <p class="feedback__source">Information vérifiée le {ex.verifiedAt.split('-').reverse().join('/')} (elle peut évoluer).</p>
        )}
      </div>
    </>
  );
}

// ---------- Énoncé et zone de réponse ----------

interface BodyProps { ex: Exercise; answer: Answer; setAnswer: (a: Answer) => void; checked: boolean; pager: RefObject<PagerHandle | null>; dock: HTMLElement | null; seed: string }

// Chaque `.keep` reste d'un seul tenant : si l'énoncé et les réponses ne tiennent pas ensemble,
// la question passe avec ses réponses sur la page suivante.
export function Body({ ex, answer, setAnswer, checked, pager, dock, seed }: BodyProps) {
  switch (ex.type) {
    case 'qcm':
    case 'estimation':
      return (
        <div class="keep">
          <RichText class="question" text={ex.question} />
          <ChoiceList ex={ex} options={ex.options} answer={answer} setAnswer={setAnswer} checked={checked} seed={seed} keepOrder={ex.type === 'estimation'} />
        </div>
      );
    case 'cas':
    case 'diagnostic':
    case 'comparaison':
      return (
        <>
          {ex.type === 'cas' && (
            <div class="scenario">
              <span class="eyebrow">Situation</span>
              <RichText text={ex.scenario} />
            </div>
          )}
          {ex.type === 'diagnostic' && <Artifact label={ex.artifact.label} text={ex.artifact.text} />}
          {ex.type === 'comparaison' && [ex.a, ex.b].map((p, i) => <Artifact key={i} label={p.label} text={p.text} />)}
          <div class="keep">
            <RichText class="question" text={ex.question} />
            <ChoiceList ex={ex} options={ex.options} answer={answer} setAnswer={setAnswer} checked={checked} seed={seed} />
          </div>
        </>
      );
    case 'vrai-faux':
      return <VraiFaux ex={ex} answer={answer} setAnswer={setAnswer} checked={checked} seed={seed} pager={pager} />;
    case 'ordre':
      return <OrdreBody ex={ex} answer={answer} setAnswer={setAnswer} checked={checked} />;
    case 'relier':
      return <RelierBody ex={ex} answer={answer} setAnswer={setAnswer} checked={checked} seed={seed} pager={pager} dock={dock} />;
    case 'trous':
      return <TrousBody ex={ex} answer={answer} setAnswer={setAnswer} checked={checked} pager={pager} dock={dock} />;
    case 'erreur':
      return <ErreurBody ex={ex} answer={answer} setAnswer={setAnswer} checked={checked} />;
  }
}

function Artifact({ label, text }: { label: string; text: string }) {
  return (
    <figure class="artifact">
      <figcaption>{label}</figcaption>
      <pre>{text}</pre>
    </figure>
  );
}

function ChoiceList({ ex, options, answer, setAnswer, checked, seed, keepOrder = false }: {
  ex: Exercise; options: Choice[]; answer: Answer; setAnswer: (a: Answer) => void; checked: boolean; seed: string; keepOrder?: boolean;
}) {
  const order = useMemo(() => (keepOrder ? options : shuffle(options, seededRng(seed))), [ex.id]);
  const multiple = ex.type === 'qcm' && ex.multiple;
  // Dans une comparaison, A et B désignent déjà les deux versions : les réponses sont numérotées.
  const keys = ex.type === 'comparaison' ? DIGITS : LETTERS;
  const selected = answer.kind === 'choice' ? answer.selected : [];
  const toggle = (id: string) => {
    if (checked) return;
    if (multiple) setAnswer({ kind: 'choice', selected: selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id] });
    else setAnswer({ kind: 'choice', selected: [id] });
  };
  return (
    <div class="choices" role={multiple ? 'group' : 'radiogroup'} aria-label="Réponses possibles">
      {multiple && !checked && <p class="hint">Plusieurs réponses possibles : coche toutes les bonnes.</p>}
      {order.map((o, i) => {
        const isSel = selected.includes(o.id);
        const state = !checked ? (isSel ? 'is-selected' : '') : o.correct ? 'is-correct' : isSel ? 'is-wrong' : 'is-dim';
        return (
          <button
            key={o.id}
            class={`choice ${state}`}
            role={multiple ? 'checkbox' : 'radio'}
            aria-checked={isSel}
            aria-disabled={checked}
            onClick={() => toggle(o.id)}
          >
            <span class="choice__key" aria-hidden="true">
              {checked && o.correct ? <Icon name="check" size={18} /> : checked && isSel ? <Icon name="close" size={18} /> : keys[i]}
            </span>
            <RichText text={o.text} as="span" class="choice__text" />
            {checked && o.correct && <span class="sr-only"> (bonne réponse)</span>}
            {checked && isSel && !o.correct && <span class="sr-only"> (ta réponse, incorrecte)</span>}
          </button>
        );
      })}
    </div>
  );
}

function VraiFaux({ ex, answer, setAnswer, checked, seed, pager }: { ex: VraiFauxEx; answer: Answer; setAnswer: (a: Answer) => void; checked: boolean; seed: string; pager: RefObject<PagerHandle | null> }) {
  const why = useRef<HTMLDivElement>(null);
  const a = answer.kind === 'vf' ? answer : { kind: 'vf' as const, value: null, justification: null };
  const order = useMemo(() => shuffle(ex.justifications, seededRng(seed)), [ex.id]);
  const set = (patch: Partial<typeof a>) => !checked && setAnswer({ ...a, ...patch });
  // Les justifications laissent deviner la réponse : une fois affichées, Vrai / Faux ne change plus.
  const locked = checked || a.value !== null;
  // Si les justifications sont sur la page suivante, on y va tout de suite.
  useEffect(() => {
    if (a.value !== null && !checked) pager.current?.show(why.current);
  }, [a.value]);
  return (
    <>
      <div class="keep">
      <p class="eyebrow">Cette affirmation est-elle vraie ?</p>
      <blockquote class="statement"><RichText text={ex.statement} /></blockquote>
      {a.value === null && <p class="hint">Choisis d'abord Vrai ou Faux : ce choix est définitif. Tu le justifies ensuite.</p>}
      <div class="vf" role="radiogroup" aria-label="Vrai ou faux">
        {[true, false].map((v) => {
          const sel = a.value === v;
          const state = !checked ? (sel ? 'is-selected' : '') : v === ex.answer ? 'is-correct' : sel ? 'is-wrong' : 'is-dim';
          return (
            <button key={String(v)} class={`choice vf__btn ${state}`} role="radio" aria-checked={sel} aria-disabled={locked} onClick={() => !locked && set({ value: v })}>
              {checked && v === ex.answer && <Icon name="check" size={20} />}
              {checked && sel && v !== ex.answer && <Icon name="close" size={20} />}
              {v ? 'Vrai' : 'Faux'}
              {checked && v === ex.answer && <span class="sr-only"> (bonne réponse)</span>}
              {checked && sel && v !== ex.answer && <span class="sr-only"> (ta réponse, incorrecte)</span>}
            </button>
          );
        })}
      </div>
      </div>
      {a.value !== null && (
        <div class="keep" ref={why}>
          <p class="eyebrow">Pourquoi ?</p>
          <div class="choices" role="radiogroup" aria-label="Justification">
            {order.map((j, i) => {
              const sel = a.justification === j.id;
              const state = !checked ? (sel ? 'is-selected' : '') : j.correct ? 'is-correct' : sel ? 'is-wrong' : 'is-dim';
              return (
                <button key={j.id} class={`choice ${state}`} role="radio" aria-checked={sel} aria-disabled={checked} onClick={() => set({ justification: j.id })}>
                  <span class="choice__key" aria-hidden="true">
                    {checked && j.correct ? <Icon name="check" size={18} /> : checked && sel ? <Icon name="close" size={18} /> : LETTERS[i]}
                  </span>
                  <RichText text={j.text} as="span" class="choice__text" />
                  {checked && j.correct && <span class="sr-only"> (bonne justification)</span>}
                  {checked && sel && !j.correct && <span class="sr-only"> (ta justification, incorrecte)</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}

// ---------- Retour détaillé par option ----------

type Mark = 'good' | 'mine' | 'other';
const MARK_LABEL: Record<Mark, string> = { good: 'La bonne réponse', mine: 'Ton choix', other: 'Autre choix' };

function ChoiceNote({ o, mark, label }: { o: Choice; mark: Mark; label?: string }) {
  return (
    <div class={`choice-note ${mark === 'good' ? 'is-correct' : 'is-wrong'}`}>
      <span class="opt-feedback__mark"><Icon name={mark === 'good' ? 'check' : 'close'} size={16} /> {label ?? MARK_LABEL[mark]}</span>
      <strong>{typo(o.text)}</strong>
      {o.feedback && <RichText text={o.feedback} />}
    </div>
  );
}

/** Ce qu'il fallait répondre. On ne répète pas une séquence, des paires ou un texte déjà justes à l'écran précédent. */
function Details({ ex, answer, correct }: { ex: Exercise; answer: Answer; correct: boolean }) {
  if (ex.type === 'ordre') return correct ? null : <OrdreDetails ex={ex} />;
  if (ex.type === 'relier') return correct ? null : <RelierDetails ex={ex} />;
  if (ex.type === 'trous') return correct ? null : <TrousDetails ex={ex} />;
  if (ex.type === 'erreur') return <ErreurDetails ex={ex} answer={answer} />;
  if (ex.type === 'vrai-faux') {
    const chosen = ex.justifications.find((j) => answer.kind === 'vf' && j.id === answer.justification);
    const good = ex.justifications.find((j) => j.correct)!;
    return (
      <>
        <ChoiceNote o={good} mark="good" label={`L'affirmation est ${ex.answer ? 'vraie' : 'fausse'}`} />
        {chosen && !chosen.correct && <ChoiceNote o={chosen} mark="mine" />}
      </>
    );
  }
  const selected = answer.kind === 'choice' ? answer.selected : [];
  const goods = ex.options.filter((o) => o.correct);
  return (
    <>
      {goods.map((o) => <ChoiceNote key={o.id} o={o} mark="good" label={goods.length > 1 ? 'Une bonne réponse' : undefined} />)}
      {ex.options.filter((o) => !o.correct && selected.includes(o.id)).map((o) => <ChoiceNote key={o.id} o={o} mark="mine" />)}
    </>
  );
}

/** Cas pratiques : la conséquence de chacun des choix non retenus. */
function OtherChoices({ ex, answer }: { ex: Exercise; answer: Answer }) {
  if (ex.type !== 'cas') return null;
  const selected = answer.kind === 'choice' ? answer.selected : [];
  return <>{ex.options.filter((o) => !o.correct && !selected.includes(o.id)).map((o) => <ChoiceNote key={o.id} o={o} mark="other" />)}</>;
}
