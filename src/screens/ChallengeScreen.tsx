// Défi du jour : 5 questions tirées de tout le contenu débloqué, identiques toute la journée.
import { useEffect, useState } from 'preact/hooks';
import type { Exercise } from '../lib/types';
import { loadExercises, unlockedExerciseIds } from '../lib/content';
import { flush, getSave, update, useSave } from '../lib/store';
import { pickChallenge, CHALLENGE_SIZE } from '../lib/daily';
import { localDay } from '../lib/dates';
import { XP } from '../lib/xp';
import { finishSession, type SessionSummary } from '../lib/session';
import { Runner, type RunResult } from '../components/Runner';
import { EndScreen } from '../components/EndScreen';
import { Tiger } from '../components/Tiger';
import { go } from '../lib/route';

export function ChallengeScreen() {
  const save = useSave();
  const [phase, setPhase] = useState<'loading' | 'intro' | 'play' | 'end' | 'error'>('loading');
  const [queue, setQueue] = useState<Exercise[]>([]);
  const [end, setEnd] = useState<{ result: RunResult; summary: SessionSummary } | null>(null);
  const today = localDay();
  const doneScore = save.stats.dailyChallenges[today];

  useEffect(() => {
    let alive = true;
    (async () => {
      const s = getSave();
      // Uniquement les niveaux déjà terminés : on ne te questionne pas sur un cours pas encore vu.
      const pool = await unlockedExerciseIds((lv) => !!s.levels[lv]?.completed);
      const ex = await loadExercises(pickChallenge(pool, today));
      if (!alive) return;
      setQueue(ex);
      setPhase('intro');
    })().catch(() => alive && setPhase('error'));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [phase]);

  const finish = (result: RunResult) => {
    const summary = finishSession(getSave(), { mode: 'challenge', tally: result.tally, outcomes: result.outcomes, seconds: result.seconds, now: new Date(), startedAt: result.startedAt });
    update(() => summary.save);
    void flush();
    setEnd({ result, summary });
    setPhase('end');
  };

  if (phase === 'loading') return <div class="loading" aria-busy="true">Préparation du défi…</div>;
  if (phase === 'play') return <Runner exercises={queue} mode="challenge" label="Défi du jour" onQuit={() => go('/')} onFinish={finish} />;
  if (phase === 'end' && end) {
    const n = end.result.tally.correct;
    return (
      <EndScreen
        title="Défi terminé !"
        message={
          end.summary.xpTotal === 0
            ? `Entraînement : ${n} sur ${CHALLENGE_SIZE}. Reviens demain pour un nouveau défi.`
            : n === CHALLENGE_SIZE ? 'Défi parfait. Reviens demain pour un nouveau tirage.' : `${n} sur ${CHALLENGE_SIZE}. Tes erreurs rejoignent tes révisions.`
        }
        tally={end.result.tally}
        summary={end.summary}
        wrongCount={0}
      />
    );
  }
  return (
    <div class="center-screen review-intro">
      <Tiger mood="encourage" size={130} fur={save.cosmetics.equipped.fur} accessory={save.cosmetics.equipped.accessory} />
      <h1>Défi du jour</h1>
      {phase === 'error' ? (
        <p class="lead">Le défi n'a pas pu être préparé. Relance l'appli.</p>
      ) : queue.length < CHALLENGE_SIZE ? (
        <p class="lead">Le défi du jour pioche dans les niveaux que tu as terminés. Termine ton premier niveau pour l'ouvrir.</p>
      ) : (
        <>
          <p class="lead">
            {CHALLENGE_SIZE} questions tirées au hasard dans tout ce que tu as débloqué, les mêmes toute la journée.
            {doneScore !== undefined
              ? ` Déjà relevé aujourd'hui (${doneScore}/${CHALLENGE_SIZE}). Tu peux le rejouer pour t'entraîner, sans XP : seule la première tentative compte.`
              : ` Seule ta première tentative compte. Bonus : +${XP.challengeDone} XP.`}
          </p>
          <button class="btn btn--primary btn--block" onClick={() => setPhase('play')}>
            {doneScore !== undefined ? 'Rejouer le défi' : 'Relever le défi'}
          </button>
        </>
      )}
      <button class="btn btn--block" onClick={() => go('/')}>Retour au parcours</button>
    </div>
  );
}
