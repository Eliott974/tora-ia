import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Exercise, Level } from '../lib/types';
import { loadLevel, worldOf, WORLDS } from '../lib/content';
import { flush, getSave, update } from '../lib/store';
import { newTally, tallyAnswer, BOSS_PASS, type SessionTally, type LevelXp } from '../lib/xp';
import { levelState } from '../lib/progress';
import { finishSession } from '../lib/session';
import { localDay } from '../lib/dates';
import { Tiger, type Mood } from '../components/Tiger';
import { Icon } from '../components/Icon';
import { Modal, ProgressBar } from '../components/ui';
import { RichText } from '../components/RichText';
import { ExerciseView } from './ExerciseView';
import { go } from '../app';

type Phase = 'loading' | 'missing' | 'locked' | 'error' | 'card' | 'play' | 'end';
interface Outcome { exerciseId: string; correct: boolean }

export function LevelScreen({ id }: { id: string }) {
  const [level, setLevel] = useState<Level | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [queue, setQueue] = useState<Exercise[]>([]);
  const [practice, setPractice] = useState(false);
  const [index, setIndex] = useState(0);
  const [tally, setTally] = useState<SessionTally>(newTally());
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [result, setResult] = useState<LevelXp | null>(null);
  const [showCard, setShowCard] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const world = worldOf(id);

  // Chaque nouvelle question (et l'écran de fin) commence en haut de l'écran.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [index, phase]);

  useEffect(() => {
    let alive = true;
    loadLevel(id)
      .then((l) => {
        if (!alive) return;
        if (!l) return setPhase('missing');
        if (levelState(getSave(), WORLDS, l.world, l.number) === 'locked') return setPhase('locked');
        setLevel(l);
        setQueue(l.exercises);
        setPhase('card');
      })
      .catch(() => alive && setPhase('error'));
    return () => {
      alive = false;
    };
  }, [id]);

  const start = (exercises: Exercise[], isPractice: boolean) => {
    setQueue(exercises);
    setPractice(isPractice);
    setIndex(0);
    setTally(newTally());
    setOutcomes([]);
    setResult(null);
    setPhase('play');
  };

  const onAnswered = (ex: Exercise, correct: boolean) => {
    setTally((t) => tallyAnswer(t, correct, practice));
    setOutcomes((o) => [...o, { exerciseId: ex.id, correct }]);
  };

  const onNext = () => {
    if (index + 1 < queue.length) {
      setIndex(index + 1);
      return;
    }
    finish();
  };

  const finish = () => {
    if (!level) return;
    const end = finishSession(getSave(), level, tally, outcomes, practice, localDay());
    update(() => end.save);
    void flush(); // écriture immédiate : iOS peut fermer l'appli juste après
    setResult(end.xp);
    setPhase('end');
  };

  if (phase === 'loading') return <div class="loading" aria-busy="true">Chargement du niveau…</div>;
  if (phase === 'error') {
    return (
      <div class="center-screen">
        <Tiger mood="triste" />
        <p>Ce niveau n'a pas pu être chargé. Relance l'appli (si une mise à jour vient d'arriver, c'est souvent la cause).</p>
        <button class="btn btn--primary" onClick={() => window.location.reload()}>Réessayer</button>
        <button class="btn" onClick={() => go('/')}>Retour au parcours</button>
      </div>
    );
  }
  if (phase === 'locked') {
    return (
      <div class="center-screen">
        <Tiger mood="reflexion" />
        <p>Ce niveau est encore verrouillé. Termine les niveaux précédents pour l'ouvrir.</p>
        <button class="btn btn--primary" onClick={() => go('/')}>Retour au parcours</button>
      </div>
    );
  }
  if (phase === 'missing' || !level) {
    return (
      <div class="center-screen">
        <Tiger mood="reflexion" />
        <p>Ce niveau n'existe pas encore.</p>
        <button class="btn" onClick={() => go('/')}>Retour au parcours</button>
      </div>
    );
  }

  const cardModal = showCard && (
    <Modal title={`Rappel : ${level.title}`} onClose={() => setShowCard(false)}>
      <CardContent level={level} />
    </Modal>
  );

  if (phase === 'card') {
    return (
      <div class="card-screen">
        <button class="icon-btn card-screen__close" onClick={() => go('/')} aria-label="Retour au parcours">
          <Icon name="close" />
        </button>
        <div class="card-screen__head" style={{ '--world': world?.color ?? '#FF7A00' }}>
          <Tiger size={96} outfit={level.world} mood="encourage" fur={getSave().cosmetics.equipped.fur} />
          <div>
            <span class="eyebrow">Monde {level.world} · {level.boss ? 'Boss' : `Niveau ${level.number}`}</span>
            <h1>{level.title}</h1>
          </div>
        </div>
        {level.boss ? (
          <p class="lead">Examen final du monde : tous les types d'exercices. Il faut au moins {Math.round(BOSS_PASS * 100)} % de bonnes réponses pour débloquer le monde suivant. Tu peux le retenter autant que tu veux.</p>
        ) : (
          <CardContent level={level} />
        )}
        <div class="sticky-footer">
          <button class="btn btn--primary btn--block" onClick={() => start(level.exercises, false)}>
            C'est parti ({level.exercises.length} questions)
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'play') {
    const ex = queue[index];
    return (
      <div class="play">
        <div class="play__top">
          <button class="icon-btn" onClick={() => setConfirmQuit(true)} aria-label="Quitter le niveau">
            <Icon name="close" />
          </button>
          <ProgressBar value={index / queue.length} label={`Question ${index + 1} sur ${queue.length}`} />
          {!level.boss && (
            <button class="icon-btn" onClick={() => setShowCard(true)} aria-label="Rappel du cours">
              <Icon name="book" />
            </button>
          )}
        </div>
        <div class="play__meta">
          <span>{practice ? 'Rejouer mes erreurs · ' : ''}Question {index + 1} / {queue.length}</span>
          {tally.combo >= 3 && (
            <span class="combo" key={tally.combo} role="status">
              <Icon name="flame" size={18} /> Combo ×{tally.combo}
            </span>
          )}
        </div>
        <ExerciseView key={`${practice}-${index}-${ex.id}`} exercise={ex} onAnswered={onAnswered} onNext={onNext} isLast={index + 1 === queue.length} />
        {cardModal}
        {confirmQuit && (
          <Modal
            title="Quitter le niveau ?"
            onClose={() => setConfirmQuit(false)}
            actions={
              <>
                <button class="btn" onClick={() => setConfirmQuit(false)}>Continuer</button>
                <button class="btn btn--danger" onClick={() => go('/')}>Quitter</button>
              </>
            }
          >
            <p>Ta progression dans ce niveau ne sera pas enregistrée.</p>
          </Modal>
        )}
      </div>
    );
  }

  return <EndScreen level={level} tally={tally} result={result!} practice={practice} outcomes={outcomes} queue={queue} onReplayErrors={(ex) => start(ex, true)} />;
}

function CardContent({ level }: { level: Level }) {
  return (
    <div class="lesson-card">
      <ul>
        {level.card.lines.map((l, i) => (
          <li key={i}><RichText text={l} as="span" /></li>
        ))}
      </ul>
      <div class="lesson-card__example">
        <span class="eyebrow">Exemple</span>
        <RichText text={level.card.example} />
      </div>
    </div>
  );
}

function EndScreen({ level, tally, result, practice, outcomes, queue, onReplayErrors }: {
  level: Level; tally: SessionTally; result: LevelXp; practice: boolean; outcomes: Outcome[]; queue: Exercise[];
  onReplayErrors: (ex: Exercise[]) => void;
}) {
  const score = tally.total ? tally.correct / tally.total : 0;
  const pct = Math.round(score * 100);
  const wrongIds = new Set(outcomes.filter((o) => !o.correct).map((o) => o.exerciseId));
  const wrong = queue.filter((e) => wrongIds.has(e.id));
  const bossFailed = level.boss && !practice && score < BOSS_PASS;
  const mood: Mood = bossFailed ? 'encourage' : score === 1 ? 'fete' : score >= 0.6 ? 'content' : 'encourage';
  const message = useMemo(() => {
    if (practice) return wrong.length ? 'Ces questions reviendront dans tes révisions.' : 'Toutes tes erreurs sont corrigées !';
    if (bossFailed) return `Presque ! Il faut ${Math.round(BOSS_PASS * 100)} % pour réussir le boss. Revois tes erreurs et retente-le.`;
    if (score === 1) return 'Parfait ! Aucune erreur.';
    if (score >= 0.8) return 'Excellent travail !';
    if (score >= 0.5) return 'Bien joué. Tes erreurs reviendront en révision.';
    return "Chaque erreur t'apprend quelque chose. Rejoue tes erreurs pour les ancrer.";
  }, []);

  return (
    <div class="end">
      <Tiger size={150} outfit={level.world} mood={mood} fur={getSave().cosmetics.equipped.fur} />
      <h1>{practice ? 'Révision terminée' : bossFailed ? 'Boss non validé' : 'Niveau terminé !'}</h1>
      <p class="lead">{message}</p>
      <div class="end__stats">
        <div class="end__stat">
          <Icon name="target" />
          <b>{pct} %</b>
          <span>{tally.correct} / {tally.total} justes</span>
        </div>
        <div class="end__stat end__stat--xp">
          <Icon name="bolt" />
          <b>+{result.total} XP</b>
          <span>{result.replayHalved ? 'niveau rejoué : moitié des XP' : 'gagnés'}</span>
        </div>
        <div class="end__stat">
          <Icon name="flame" />
          <b>×{tally.bestCombo}</b>
          <span>meilleur combo</span>
        </div>
      </div>
      {!practice && (
        <ul class="xp-detail" aria-label="Détail des XP">
          <li><span>Bonnes réponses et combos</span><b>{result.answers}</b></li>
          {result.completion > 0 && <li><span>Niveau terminé</span><b>{result.completion}</b></li>}
          {result.perfect > 0 && <li><span>Sans faute</span><b>{result.perfect}</b></li>}
          {result.boss > 0 && <li><span>Boss vaincu</span><b>{result.boss}</b></li>}
          {result.replayHalved && <li><span>Niveau rejoué</span><b>÷ 2</b></li>}
        </ul>
      )}
      <div class="end__actions">
        {wrong.length > 0 && (
          <button class="btn btn--block" onClick={() => onReplayErrors(wrong)}>
            <Icon name="refresh" /> Rejouer mes erreurs ({wrong.length})
          </button>
        )}
        <button class="btn btn--primary btn--block" onClick={() => go('/')}>Continuer</button>
      </div>
    </div>
  );
}
