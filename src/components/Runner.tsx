// Lecteur de partie : enchaîne les exercices, compte le combo et le temps actif.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { Exercise, Outcome } from '../lib/types';
import { newTally, tallyAnswer, type PlayMode, type SessionTally } from '../lib/xp';
import { ExerciseView } from '../screens/ExerciseView';
import { Icon } from './Icon';
import { Modal, ProgressBar } from './ui';

export interface RunResult { tally: SessionTally; outcomes: Outcome[]; seconds: number }

/** Temps maximal compté par question (évite de compter un téléphone posé sur la table). */
const MAX_SECONDS_PER_EXERCISE = 120;

interface Props {
  exercises: Exercise[];
  mode: PlayMode;
  label?: string;
  reminder?: ComponentChildren; // contenu du bouton « Rappel », s'il y en a un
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

  // Le chronomètre est remis à zéro au clic sur « Continuer » (dans addTime), pas ici :
  // un effet peut s'exécuter avec du retard, ce qui fausserait la mesure du temps.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [index]);

  const addTime = () => {
    seconds.current += Math.min(MAX_SECONDS_PER_EXERCISE, (Date.now() - shownAt.current) / 1000);
    shownAt.current = Date.now();
  };

  const onAnswered = (ex: Exercise, correct: boolean) => {
    addTime();
    setTally((t) => tallyAnswer(t, correct, mode));
    setOutcomes((o) => [...o, { exerciseId: ex.id, correct, type: ex.type }]);
  };

  const onNext = () => {
    addTime(); // temps de lecture de l'explication
    if (index + 1 < exercises.length) setIndex(index + 1);
    else onFinish({ tally, outcomes, seconds: seconds.current });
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
      <div class="play__meta">
        <span>{label ? `${label} · ` : ''}Question {index + 1} / {exercises.length}</span>
        {tally.combo >= 3 && (
          <span class={`combo ${tally.combo >= 10 ? 'combo--max' : tally.combo >= 5 ? 'combo--hot' : ''}`} key={tally.combo} role="status">
            <Icon name="flame" size={18} /> Combo ×{tally.combo}
          </span>
        )}
      </div>
      <ExerciseView key={`${index}-${ex.id}`} exercise={ex} onAnswered={onAnswered} onNext={onNext} isLast={index + 1 === exercises.length} />
      {showCard && reminder && (
        <Modal title={reminderTitle ?? 'Rappel'} onClose={() => setShowCard(false)}>
          {reminder}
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
