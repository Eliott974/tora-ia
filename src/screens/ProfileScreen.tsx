import { useEffect, useState } from 'preact/hooks';
import { useSave } from '../lib/store';
import { Tiger } from '../components/Tiger';
import { ProgressBar } from '../components/ui';
import { Icon } from '../components/Icon';
import { levelProgress, titleFor, MAX_PLAYER_LEVEL } from '../lib/xp';
import { WORLDS, loadExercises } from '../lib/content';
import { BADGES } from '../lib/badges';
import { accuracyByWorld, activityCalendar, totalMinutes, weakestExercises } from '../lib/stats';
import { displayedStreak } from '../lib/streak';
import { localDay } from '../lib/dates';
import { go } from '../lib/route';
import { plural } from '../lib/typo';
import type { Exercise } from '../lib/types';

function exerciseLabel(ex: Exercise): string {
  const t = 'question' in ex ? ex.question : 'statement' in ex ? ex.statement : '';
  return t.replace(/\*\*|`/g, '').slice(0, 90) + (t.length > 90 ? '…' : '');
}

export function ProfileScreen() {
  const save = useSave();
  const today = localDay();
  const { xp, streak } = save.player;
  const lp = levelProgress(xp);
  const levels = Object.values(save.levels);
  const completed = levels.filter((l) => l.completed).length;
  const stats = Object.values(save.answers);
  const correct = stats.reduce((n, s) => n + s.correct, 0);
  const seen = stats.reduce((n, s) => n + s.seen, 0);
  const badgeCount = BADGES.filter((b) => save.badges[b.id]).length;
  const weak = weakestExercises(save);
  const streakDays = displayedStreak(save, today);
  const [weakText, setWeakText] = useState<Record<string, string>>({});
  const calendar = activityCalendar(save, today);

  useEffect(() => {
    let alive = true;
    loadExercises(weak.map((w) => w.id))
      .then((ex) => alive && setWeakText(Object.fromEntries(ex.map((e) => [e.id, exerciseLabel(e)]))))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [weak.map((w) => w.id).join()]);

  return (
    <div class="profile">
      <div class="profile__hero">
        <Tiger size={140} mood="content" fur={save.cosmetics.equipped.fur} accessory={save.cosmetics.equipped.accessory} />
        <div>
          <h1>{titleFor(lp.level)}</h1>
          <p class="muted">Niveau {lp.level} · {xp} XP</p>
          {lp.level >= MAX_PLAYER_LEVEL ? (
            <p class="small muted">Niveau maximal atteint. Respect.</p>
          ) : (
            <>
              <ProgressBar value={lp.into / lp.needed} label={`Progression vers le niveau ${lp.level + 1}`} />
              <p class="small muted">{lp.needed - lp.into} XP avant le niveau {lp.level + 1}</p>
            </>
          )}
        </div>
      </div>

      <div class="profile__links">
        <a class="btn btn--block" href="#/badges"><Icon name="star" /> Badges ({badgeCount}/{BADGES.length})</a>
        <a class="btn btn--block" href="#/garde-robe">
          <Icon name="chest" /> Garde-robe{save.chests > 0 ? ` (${save.chests} coffre${save.chests > 1 ? 's' : ''})` : ''}
        </a>
      </div>

      <div class="grid-stats">
        <Stat icon="flame" value={streakDays} label={plural(streakDays, 'jour de série', 'jours de série')} />
        <Stat icon="star" value={streak.best} label="record de série" />
        <Stat icon="snow" value={save.player.freezes} label={plural(save.player.freezes, 'gel en réserve', 'gels en réserve')} />
        <Stat icon="check" value={completed} label={plural(completed, 'niveau terminé', 'niveaux terminés')} />
        <Stat icon="target" value={seen ? `${Math.round((correct / seen) * 100)} %` : '—'} label="précision" />
        <Stat icon="calendar" value={`${totalMinutes(save)} min`} label="temps d'entraînement" />
      </div>

      <section class="panel">
        <h2><Icon name="calendar" /> Régularité (12 semaines)</h2>
        <div class="heatmap" role="img" aria-label={`${calendar.filter((d) => d.minutes > 0).length} jours d'entraînement sur les 12 dernières semaines`}>
          {calendar.map((d) => (
            <span
              key={d.day}
              class={`heatmap__day ${d.goal ? 'is-goal' : d.minutes > 0 ? 'is-some' : ''} ${d.day === today ? 'is-today' : ''}`}
              title={`${d.day} : ${d.minutes} min${d.goal ? ', objectif atteint' : ''}`}
            />
          ))}
        </div>
        <p class="small muted heatmap__legend">
          <span class="heatmap__day" /> rien <span class="heatmap__day is-some" /> entraînement <span class="heatmap__day is-goal" /> objectif atteint
        </p>
      </section>

      <section class="panel">
        <h2>Précision par monde</h2>
        {accuracyByWorld(save).map((a) => {
          const w = WORLDS[a.world - 1];
          const done = w.levels.filter((_, i) => save.levels[`m${String(w.number).padStart(2, '0')}-n${String(i + 1).padStart(2, '0')}`]?.completed).length;
          return (
            <div class="world-row" key={w.number}>
              <span class="world-row__name">{w.number}. {w.title}</span>
              <ProgressBar value={a.seen ? a.correct / a.seen : 0} label={`Monde ${w.number} : précision ${a.seen ? Math.round((a.correct / a.seen) * 100) : 0} %`} color={w.color} />
              <span class="world-row__count">{a.seen ? `${Math.round((a.correct / a.seen) * 100)} %` : '—'}</span>
              <span class="sr-only">{done} niveaux terminés sur {w.levels.length}</span>
            </div>
          );
        })}
      </section>

      <section class="panel">
        <h2>Points faibles</h2>
        {weak.length ? (
          <>
            <ul class="weak-list">
              {weak.map((w) => (
                <li key={w.id}>
                  <span>{weakText[w.id] ?? w.id}</span>
                  <b>{w.wrong} erreur{w.wrong > 1 ? 's' : ''} / {w.seen}</b>
                </li>
              ))}
            </ul>
            <button class="btn btn--block" onClick={() => go('/revisions')}><Icon name="refresh" /> Aller aux révisions</button>
          </>
        ) : (
          <p class="muted">Pas encore de point faible : continue !</p>
        )}
      </section>
    </div>
  );
}

function Stat({ icon, value, label }: { icon: string; value: string | number; label: string }) {
  return (
    <div class="stat-card">
      <Icon name={icon} />
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}
