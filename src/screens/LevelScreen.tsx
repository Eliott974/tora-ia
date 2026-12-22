import { useEffect, useState } from 'preact/hooks';
import type { Exercise, Level } from '../lib/types';
import { loadLevel, worldOf, WORLDS } from '../lib/content';
import { flush, getSave, update } from '../lib/store';
import { BOSS_PASS } from '../lib/xp';
import { levelState } from '../lib/progress';
import { finishSession, type SessionSummary } from '../lib/session';
import { Tiger } from '../components/Tiger';
import { Icon } from '../components/Icon';
import { RichText } from '../components/RichText';
import { Runner, type RunResult } from '../components/Runner';
import { EndScreen } from '../components/EndScreen';
import { Pager } from '../components/Pager';
import { go } from '../lib/route';

type Phase = 'loading' | 'missing' | 'locked' | 'error' | 'card' | 'play' | 'end';

export function LevelScreen({ id }: { id: string }) {
  const [level, setLevel] = useState<Level | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [queue, setQueue] = useState<Exercise[]>([]);
  const [practice, setPractice] = useState(false);
  const [run, setRun] = useState(0); // force un nouveau Runner à chaque partie
  const [end, setEnd] = useState<{ result: RunResult; summary: SessionSummary } | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [phase]);

  useEffect(() => {
    let alive = true;
    loadLevel(id)
      .then((l) => {
        if (!alive) return;
        if (!l) return setPhase('missing');
        if (levelState(getSave(), WORLDS, l.world, l.number) === 'locked') return setPhase('locked');
        setLevel(l);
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
    setRun((r) => r + 1);
    setEnd(null);
    setPhase('play');
  };

  const finish = (result: RunResult) => {
    if (!level) return;
    const summary = finishSession(getSave(), {
      mode: practice ? 'practice' : 'level',
      level: { id: level.id, boss: level.boss },
      tally: result.tally,
      outcomes: result.outcomes,
      seconds: result.seconds,
      now: new Date(),
      startedAt: result.startedAt,
    });
    update(() => summary.save);
    void flush(); // écriture immédiate : iOS peut fermer l'appli juste après
    setEnd({ result, summary });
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

  if (phase === 'card') return <LessonPages level={level} onStart={() => start(level.exercises, false)} />;

  if (phase === 'play') {
    return (
      <Runner
        key={run}
        exercises={queue}
        mode={practice ? 'practice' : 'level'}
        label={practice ? 'Rejouer mes erreurs' : undefined}
        reminder={level.boss ? undefined : (close) => (
          <Pager
            footer={(p) => p.last
              ? <button class="btn btn--primary btn--block" onClick={close}>Fermer</button>
              : <button class="btn btn--primary btn--block" onClick={p.next}>Suite <Icon name="arrow" /></button>}
          >
            <CardContent level={level} />
          </Pager>
        )}
        reminderTitle={`Rappel : ${level.title}`}
        onQuit={() => go('/')}
        onFinish={finish}
      />
    );
  }

  const { result, summary } = end!;
  const wrongIds = new Set(result.outcomes.filter((o) => !o.correct).map((o) => o.exerciseId));
  const wrong = queue.filter((e) => wrongIds.has(e.id));
  const score = result.tally.total ? result.tally.correct / result.tally.total : 0;
  const message = practice
    ? wrong.length ? 'Ces questions reviendront dans tes révisions.' : 'Toutes tes erreurs sont corrigées !'
    : summary.bossFailed ? `Presque ! Il faut ${Math.round(BOSS_PASS * 100)} % pour réussir le boss. Revois tes erreurs et retente-le.`
    : score === 1 ? 'Parfait ! Aucune erreur.'
    : score >= 0.8 ? 'Excellent travail !'
    : score >= 0.5 ? 'Bien joué. Tes erreurs reviendront en révision.'
    : "Chaque erreur t'apprend quelque chose. Rejoue tes erreurs pour les ancrer.";
  return (
    <EndScreen
      title={practice ? 'Erreurs rejouées' : summary.bossFailed ? 'Boss non validé' : 'Niveau terminé !'}
      message={message}
      outfit={level.world}
      tally={result.tally}
      summary={summary}
      wrongCount={wrong.length}
      onReplayErrors={() => start(wrong, true)}
    />
  );
}

/** Le cours avant un niveau, sur des pages à balayer. */
export function LessonPages({ level, onStart }: { level: Level; onStart: () => void }) {
  const eq = getSave().cosmetics.equipped;
  return (
    <div class="card-screen">
      <button class="icon-btn card-screen__close" onClick={() => go('/')} aria-label="Retour au parcours">
        <Icon name="close" />
      </button>
      <Pager
        right={(p) => !p.last && <button class="link-btn" onClick={() => onStart()} aria-label="Passer le cours">Passer<span class="wide"> le cours</span></button>}
        footer={(p) =>
          p.last ? (
            <button class="btn btn--primary btn--block" onClick={() => onStart()}>
              C'est parti
            </button>
          ) : (
            <button class="btn btn--primary btn--block" onClick={p.next}>Suite <Icon name="arrow" /></button>
          )
        }
      >
        <div class="card-screen__head" style={{ '--world': worldOf(level.id)?.color ?? '#FF7A00' }}>
          <Tiger size={80} outfit={level.world} mood="encourage" fur={eq.fur} accessory={eq.accessory} />
          <div>
            <span class="eyebrow">Monde {level.world} · {level.boss ? 'Boss' : `Niveau ${level.number}`}</span>
            <h1>{level.title}</h1>
          </div>
        </div>
        {level.boss ? (
          <p class="lead">
            Examen final du monde : tous les types d'exercices. Il faut au moins {Math.round(BOSS_PASS * 100)} % de bonnes réponses pour débloquer le
            monde suivant. Tu peux le retenter autant que tu veux.
          </p>
        ) : (
          <CardContent level={level} />
        )}
      </Pager>
    </div>
  );
}

export function CardContent({ level }: { level: Level }) {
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
