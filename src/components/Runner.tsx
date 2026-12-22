// Lecteur de partie : enchaîne les exercices, compte le combo et le temps actif.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { Exercise, Outcome } from '../lib/types';
import { newTally, tallyAnswer, type PlayMode, type SessionTally } from '../lib/xp';
import { ExerciseView, TYPE_LABEL } from '../screens/ExerciseView';
import { playFx } from '../lib/fx';
import { isBackless } from '../lib/route';
import { Icon } from './Icon';
import { Modal, ProgressBar } from './ui';

export interface RunResult { tally: SessionTally; outcomes: Outcome[]; seconds: number; startedAt: Date }

/** Temps maximal compté par question (évite de compter un téléphone posé sur la table). */
const MAX_SECONDS_PER_EXERCISE = 120;

interface Props {
  exercises: Exercise[];
  mode: PlayMode;
  label?: string;
  reminder?: (close: () => void) => ComponentChildren; // contenu du bouton « Rappel », s'il y en a un
  reminderTitle?: string;
  onQuit: () => void;
  onFinish: (r: RunResult) => void;
}

export function Runner({ exercises, mode, label, reminder, reminderTitle, onQuit, onFinish }: Props) {
  const [index, setIndex] = useState(0);
  const [tally, setTally] = useState<SessionTally>(newTally());
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [showCard, setShowCard] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const seconds = useRef(0);
  const shownAt = useRef(Date.now());
  const spentOnThis = useRef(0); // temps déjà compté pour la question en cours
  const startedAt = useRef(new Date());
  const done = useRef(false);
  const heading = useRef<HTMLDivElement>(null);

  // Le chronomètre est remis à zéro au clic sur « Continuer » (dans addTime), pas ici :
  // un effet peut s'exécuter avec du retard, ce qui fausserait la mesure du temps.
  useEffect(() => {
    window.scrollTo(0, 0);
    // VoiceOver : on se place au début de la nouvelle question.
    if (index > 0) heading.current?.focus({ preventScroll: true });
  }, [index]);

  // Un seul plafond par question (réponse + lecture de l'explication).
  const addTime = () => {
    const delta = Math.max(0, (Date.now() - shownAt.current) / 1000);
    const add = Math.min(delta, MAX_SECONDS_PER_EXERCISE - spentOnThis.current);
    if (add > 0) {
      seconds.current += add;
      spentOnThis.current += add;
    }
    shownAt.current = Date.now();
  };

  // Le temps passé appli en arrière-plan ne compte pas.
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') addTime();
      else shownAt.current = Date.now();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Retour du navigateur : on demande confirmation au lieu de perdre la partie.
  // Inutile dans l'appli installée sur iPhone, qui n'a pas d'historique (sauf reste d'une version précédente).
  useLayoutEffect(() => {
    if (isBackless() && window.history.length <= 1) return;
    const here = window.location.hash;
    window.history.pushState(null, '', window.location.href);
    const onPop = () => {
      if (window.location.hash !== here || done.current) return; // vraie navigation
      window.history.pushState(null, '', window.location.href);
      setConfirmQuit(true);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const onAnswered = (ex: Exercise, correct: boolean) => {
    addTime();
    const next = tallyAnswer(tally, correct, mode);
    playFx(!correct ? 'ko' : [3, 5, 10].includes(next.combo) || (next.combo > 10 && next.combo % 5 === 0) ? 'combo' : 'ok');
    setTally(next);
    setOutcomes((o) => [...o, { exerciseId: ex.id, correct, type: ex.type }]);
  };

  const onNext = () => {
    if (done.current) return;
    addTime(); // temps de lecture de l'explication
    spentOnThis.current = 0;
    if (index + 1 < exercises.length) setIndex(index + 1);
    else {
      done.current = true; // jamais deux fins de partie (XP comptés deux fois)
      onFinish({ tally, outcomes, seconds: seconds.current, startedAt: startedAt.current });
    }
  };

  const ex = exercises[index];
  return (
    <div class="play">
      <div class="play__top">
        <button class="icon-btn" onClick={() => setConfirmQuit(true)} aria-label="Quitter">
          <Icon name="close" />
        </button>
        <ProgressBar value={index / exercises.length} label={`Question ${index + 1} sur ${exercises.length}`} />
        {reminder && (
          <button class="icon-btn" onClick={() => setShowCard(true)} aria-label="Rappel du cours">
            <Icon name="book" />
          </button>
        )}
      </div>
      <div class="play__meta" ref={heading} tabIndex={-1}>
        <span class="play__where">{label ? `${label} · ` : ''}Question {index + 1} / {exercises.length}</span>
        {tally.combo < 3 && <span class="chip">{TYPE_LABEL[ex.type]}</span>}
        {tally.combo >= 3 && (
          <span class={`combo ${tally.combo >= 10 ? 'combo--max' : tally.combo >= 5 ? 'combo--hot' : ''}`} key={tally.combo} role="status">
            <Icon name="flame" size={18} /> Combo ×{tally.combo}
          </span>
        )}
      </div>
      <ExerciseView key={`${index}-${ex.id}`} exercise={ex} onAnswered={onAnswered} onNext={onNext} isLast={index + 1 === exercises.length} />
      {showCard && reminder && (
        <Modal title={reminderTitle ?? 'Rappel'} paged onClose={() => setShowCard(false)}>
          {reminder(() => setShowCard(false))}
        </Modal>
      )}
      {confirmQuit && (
        <Modal
          title="Quitter ?"
          onClose={() => setConfirmQuit(false)}
          actions={
            <>
              <button class="btn" onClick={() => setConfirmQuit(false)}>Continuer</button>
              <button class="btn btn--danger" onClick={onQuit}>Quitter</button>
            </>
          }
        >
          <p>Les réponses de cette partie ne seront pas enregistrées.</p>
        </Modal>
      )}
    </div>
  );
}
