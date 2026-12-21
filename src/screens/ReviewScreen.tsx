// Révisions du jour : les questions ratées qui reviennent à intervalles croissants (Leitner).
import { useEffect, useState } from 'preact/hooks';
import type { Exercise, Save } from '../lib/types';
import { loadExercises } from '../lib/content';
import { flush, getSave, update, useSave } from '../lib/store';
import { dueIds } from '../lib/leitner';
import { localDay, diffDays } from '../lib/dates';
import { finishSession, type SessionSummary } from '../lib/session';
import { Runner, type RunResult } from '../components/Runner';
import { EndScreen } from '../components/EndScreen';
import { Tiger } from '../components/Tiger';
import { go } from '../lib/route';

export const REVIEW_BATCH = 15;

/** Retire des révisions les questions qui n'existent plus dans le contenu. */
export function removeOrphans(save: Save, ids: string[]): Save {
  const answers = { ...save.answers };
  for (const id of ids) delete answers[id];
  return { ...save, answers };
}

/** Prochaine date de révision (pour l'afficher quand il n'y a rien à revoir). */
export function nextReviewDay(answers: Record<string, { box: number; dueDay: string | null }>): string | null {
  const days = Object.values(answers).filter((a) => a.box >= 1 && a.box <= 5 && a.dueDay).map((a) => a.dueDay!);
  return days.length ? days.sort()[0] : null;
}

export function ReviewScreen() {
  const save = useSave();
  const [phase, setPhase] = useState<'intro' | 'loading' | 'play' | 'end' | 'error'>('intro');
  const [queue, setQueue] = useState<Exercise[]>([]);
  const [end, setEnd] = useState<{ result: RunResult; summary: SessionSummary } | null>(null);
  const today = localDay();
  const due = dueIds(save.answers, today);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [phase]);

  const start = async () => {
    setPhase('loading');
    try {
      // On charge toutes les questions dues : celles qui n'existent plus dans le contenu (renumérotées,
      // supprimées) sont retirées des révisions, pour ne jamais bloquer la file.
      const all = await loadExercises(due);
      const found = new Set(all.map((e) => e.id));
      const orphans = due.filter((id) => !found.has(id));
      if (orphans.length) update((s) => removeOrphans(s, orphans));
      const ex = all.slice(0, REVIEW_BATCH);
      if (!ex.length) return setPhase('intro');
      setQueue(ex);
      setPhase('play');
    } catch {
      setPhase('error');
    }
  };

  const finish = (result: RunResult) => {
    const summary = finishSession(getSave(), { mode: 'review', tally: result.tally, outcomes: result.outcomes, seconds: result.seconds, now: new Date(), startedAt: result.startedAt });
    update(() => summary.save);
    void flush();
    setEnd({ result, summary });
    setPhase('end');
  };

  if (phase === 'loading') return <div class="loading" aria-busy="true">Préparation des révisions…</div>;
  if (phase === 'error') {
    return (
      <div class="center-screen">
        <Tiger mood="triste" />
        <p>Les révisions n'ont pas pu être chargées. Relance l'appli (si une mise à jour vient d'arriver, c'est souvent la cause).</p>
        <button class="btn btn--primary" onClick={() => window.location.reload()}>Réessayer</button>
        <button class="btn" onClick={() => go('/')}>Retour au parcours</button>
      </div>
    );
  }
  if (phase === 'play') return <Runner exercises={queue} mode="review" label="Révisions" onQuit={() => go('/')} onFinish={finish} />;
  if (phase === 'end' && end) {
    const left = dueIds(getSave().answers, today).length;
    return (
      <EndScreen
        title="Révisions terminées"
        message={
          left > 0
            ? `Encore ${left} question${left > 1 ? 's' : ''} à revoir aujourd'hui.`
            : 'Les questions réussies reviendront plus tard, à intervalles de plus en plus longs.'
        }
        tally={end.result.tally}
        summary={end.summary}
        wrongCount={0}
      />
    );
  }

  const next = nextReviewDay(save.answers);
  return (
    <div class="center-screen review-intro">
      <Tiger mood={due.length ? 'encourage' : 'content'} size={130} fur={save.cosmetics.equipped.fur} accessory={save.cosmetics.equipped.accessory} />
      <h1>Révisions du jour</h1>
      {due.length ? (
        <>
          <p class="lead">
            {due.length} question{due.length > 1 ? 's' : ''} à revoir. Chaque bonne réponse l'espace davantage : 1, 3, 7, 16 puis 35 jours,
            jusqu'à la maîtrise.
          </p>
          <button class="btn btn--primary btn--block" onClick={() => void start()}>
            Réviser {Math.min(due.length, REVIEW_BATCH)} question{Math.min(due.length, REVIEW_BATCH) > 1 ? 's' : ''}
          </button>
        </>
      ) : (
        <p class="lead">
          Rien à revoir aujourd'hui.
          {next ? ` Prochaine révision ${diffDays(today, next) === 1 ? 'demain' : `dans ${diffDays(today, next)} jours`}.` : ' Les questions que tu rates reviendront ici.'}
        </p>
      )}
      <button class="btn btn--block" onClick={() => go('/')}>Retour au parcours</button>
    </div>
  );
}
