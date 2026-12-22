import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Choice, Exercise, VraiFauxEx } from '../lib/types';
import { emptyAnswer, grade, isComplete, type Answer } from '../lib/grade';
import { shuffle } from '../lib/random';
import { typo } from '../lib/typo';
import { RichText } from '../components/RichText';
import { Icon } from '../components/Icon';
import { prefersReducedMotion } from '../lib/platform';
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
  const feedbackRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const checkedAt = useRef(0);

  const check = () => {
    if (!isComplete(ex, answer) || checked) return;
    const ok = grade(ex, answer);
    checkedAt.current = Date.now();
    setCorrect(ok);
    setChecked(true);
    onAnswered(ex, ok);
  };

  // « Continuer » apparaît au même endroit que « Vérifier » : une double tape trop rapide
  // ne doit pas faire sauter l'explication.
  const next = () => {
    if (Date.now() - checkedAt.current < 450) return;
    onNext();
  };

  useEffect(() => {
    if (!checked) return;
    feedbackRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    titleRef.current?.focus({ preventScroll: true });
  }, [checked]);

  const multiple = ex.type === 'qcm' && ex.multiple;
  const chip = ex.type === 'qcm' && ex.multiple ? 'QCM · plusieurs réponses' : TYPE_LABEL[ex.type];

  return (
    <div class={`exercise exercise--${ex.type}`}>
      <span class="chip">{chip}</span>
      <Body ex={ex} answer={answer} setAnswer={setAnswer} checked={checked} />

      {checked && (
        <div ref={feedbackRef} class={`feedback ${correct ? 'feedback--ok' : 'feedback--ko'}`}>
          <div class="feedback__head">
            <Icon name={correct ? 'check' : 'close'} size={28} />
            <h2 ref={titleRef} tabIndex={-1}>{correct ? 'Bonne réponse !' : multiple ? 'Pas tout à fait : il fallait toutes les bonnes réponses' : 'Pas tout à fait'}</h2>
          </div>
          <Details ex={ex} answer={answer} />
          <div class="feedback__block">
            <h3>Pourquoi</h3>
            <RichText text={ex.explanation} />
          </div>
          <div class="feedback__trap">
            <h3><Icon name="shield" size={20} /> Piège à retenir</h3>
            <RichText text={ex.trap} />
          </div>
          {ex.volatile && ex.verifiedAt && (
            <p class="feedback__source">Information vérifiée le {ex.verifiedAt.split('-').reverse().join('/')} (elle peut évoluer).</p>
          )}
        </div>
      )}

      <div class="sticky-footer">
        {!checked ? (
          <button class="btn btn--primary btn--block" disabled={!isComplete(ex, answer)} onClick={check}>
            Vérifier
          </button>
        ) : (
          <button class={`btn btn--block ${correct ? 'btn--success' : 'btn--primary'}`} onClick={next}>
            {isLast ? 'Voir mon résultat' : 'Continuer'} <Icon name="arrow" />
          </button>
        )}
      </div>
    </div>
  );
}

// ---------- Énoncé et zone de réponse ----------

function Body({ ex, answer, setAnswer, checked }: { ex: Exercise; answer: Answer; setAnswer: (a: Answer) => void; checked: boolean }) {
  switch (ex.type) {
    case 'qcm':
    case 'estimation':
      return (
        <>
          <RichText class="question" text={ex.question} />
          <ChoiceList ex={ex} options={ex.options} answer={answer} setAnswer={setAnswer} checked={checked} keepOrder={ex.type === 'estimation'} />
        </>
      );
    case 'cas':
      return (
        <>
          <div class="scenario">
            <span class="eyebrow">Situation</span>
            <RichText text={ex.scenario} />
          </div>
          <RichText class="question" text={ex.question} />
          <ChoiceList ex={ex} options={ex.options} answer={answer} setAnswer={setAnswer} checked={checked} />
        </>
      );
    case 'diagnostic':
      return (
        <>
          <RichText class="question" text={ex.question} />
          <figure class="artifact">
            <figcaption>{ex.artifact.label}</figcaption>
            <pre>{ex.artifact.text}</pre>
          </figure>
          <ChoiceList ex={ex} options={ex.options} answer={answer} setAnswer={setAnswer} checked={checked} />
        </>
      );
    case 'comparaison':
      return (
        <>
          <RichText class="question" text={ex.question} />
          <div class="compare">
            {[ex.a, ex.b].map((p, i) => (
              <figure class="compare__panel" key={i}>
                <figcaption>{p.label}</figcaption>
                <pre>{p.text}</pre>
              </figure>
            ))}
          </div>
          <ChoiceList ex={ex} options={ex.options} answer={answer} setAnswer={setAnswer} checked={checked} />
        </>
      );
    case 'vrai-faux':
      return <VraiFaux ex={ex} answer={answer} setAnswer={setAnswer} checked={checked} />;
    case 'ordre':
      return <OrdreBody ex={ex} answer={answer} setAnswer={setAnswer} checked={checked} />;
    case 'relier':
      return <RelierBody ex={ex} answer={answer} setAnswer={setAnswer} checked={checked} />;
    case 'trous':
      return <TrousBody ex={ex} answer={answer} setAnswer={setAnswer} checked={checked} />;
    case 'erreur':
      return <ErreurBody ex={ex} answer={answer} setAnswer={setAnswer} checked={checked} />;
  }
}

function ChoiceList({ ex, options, answer, setAnswer, checked, keepOrder = false }: {
  ex: Exercise; options: Choice[]; answer: Answer; setAnswer: (a: Answer) => void; checked: boolean; keepOrder?: boolean;
}) {
  const order = useMemo(() => (keepOrder ? options : shuffle(options)), [ex.id]);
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

function VraiFaux({ ex, answer, setAnswer, checked }: { ex: VraiFauxEx; answer: Answer; setAnswer: (a: Answer) => void; checked: boolean }) {
  const a = answer.kind === 'vf' ? answer : { kind: 'vf' as const, value: null, justification: null };
  const order = useMemo(() => shuffle(ex.justifications), [ex.id]);
  const set = (patch: Partial<typeof a>) => !checked && setAnswer({ ...a, ...patch });
  // Les justifications laissent deviner la réponse : une fois affichées, Vrai / Faux ne change plus.
  const locked = checked || a.value !== null;
  return (
    <>
      <p class="eyebrow">Cette affirmation est-elle vraie ?</p>
      <blockquote class="statement"><RichText text={ex.statement} /></blockquote>
      {!checked && <p class="hint">Choisis d'abord Vrai ou Faux : ce choix est définitif. Tu le justifies ensuite.</p>}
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
      {a.value !== null && (
        <>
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
        </>
      )}
    </>
  );
}

// ---------- Retour détaillé par option ----------

function Details({ ex, answer }: { ex: Exercise; answer: Answer }) {
  if (ex.type === 'ordre') return <OrdreDetails ex={ex} />;
  if (ex.type === 'relier') return <RelierDetails ex={ex} />;
  if (ex.type === 'trous') return <TrousDetails ex={ex} />;
  if (ex.type === 'erreur') return <ErreurDetails ex={ex} answer={answer} />;
  if (ex.type === 'vrai-faux') {
    const a = answer.kind === 'vf' ? answer : null;
    const chosen = ex.justifications.find((j) => j.id === a?.justification);
    const good = ex.justifications.find((j) => j.correct)!;
    return (
      <div class="feedback__block">
        <p><strong>L'affirmation est {ex.answer ? 'vraie' : 'fausse'}.</strong> La bonne justification : {typo(good.text)}</p>
        {chosen && !chosen.correct && chosen.feedback && (
          <div class="feedback__opt">
            <p><strong>Tu as choisi :</strong> {typo(chosen.text)}</p>
            <p>{typo(chosen.feedback)}</p>
          </div>
        )}
      </div>
    );
  }
  if (!('options' in ex)) return null;
  const selected = answer.kind === 'choice' ? answer.selected : [];
  const showAll = ex.type === 'cas';
  const goods = ex.options.filter((o) => o.correct);
  const shown = ex.options.filter((o) => o.feedback && (showAll || o.correct || selected.includes(o.id)));
  return (
    <div class="feedback__block">
      <p class="feedback__answer">
        <strong>{goods.length > 1 ? 'Les bonnes réponses : ' : 'La bonne réponse : '}</strong>
        {typo(goods.map((o) => o.text).join(' · '))}
      </p>
      {shown.length > 0 && <h3>{showAll ? 'Conséquences de chaque choix' : 'Détail'}</h3>}
      <ul class="opt-feedback">
        {shown.map((o) => (
          <li key={o.id} class={o.correct ? 'is-correct' : 'is-wrong'}>
            <span class="opt-feedback__mark">
              <Icon name={o.correct ? 'check' : 'close'} size={16} />
              {o.correct ? 'Bon choix' : selected.includes(o.id) ? 'Ton choix' : 'Autre choix'}
            </span>
            <strong>{typo(o.text)}</strong>
            <RichText text={o.feedback!} />
          </li>
        ))}
      </ul>
    </div>
  );
}
