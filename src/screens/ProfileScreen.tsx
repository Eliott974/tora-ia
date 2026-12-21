import { useSave } from '../lib/store';
import { Tiger } from '../components/Tiger';
import { ProgressBar } from '../components/ui';
import { Icon } from '../components/Icon';
import { levelProgress, titleFor, MAX_PLAYER_LEVEL } from '../lib/xp';
import { WORLDS } from '../lib/content';
import { levelId } from '../lib/progress';

export function ProfileScreen() {
  const save = useSave();
  const { xp, streak } = save.player;
  const lp = levelProgress(xp);
  const levels = Object.values(save.levels);
  const completed = levels.filter((l) => l.completed).length;
  const perfect = levels.filter((l) => l.perfect).length;
  const stats = Object.values(save.answers);
  const correct = stats.reduce((n, s) => n + s.correct, 0);
  const seen = stats.reduce((n, s) => n + s.seen, 0);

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

      <div class="grid-stats">
        <Stat icon="flame" value={streak.current} label="jours de série" />
        <Stat icon="star" value={streak.best} label="record de série" />
        <Stat icon="check" value={completed} label="niveaux terminés" />
        <Stat icon="crown" value={perfect} label="niveaux parfaits" />
        <Stat icon="target" value={seen ? `${Math.round((correct / seen) * 100)} %` : '—'} label="précision" />
        <Stat icon="bolt" value={seen} label="réponses données" />
      </div>

      <section class="panel">
        <h2>Progression par monde</h2>
        {WORLDS.map((w) => {
          const done = w.levels.filter((_, i) => save.levels[levelId(w.number, i + 1)]?.completed).length;
          return (
            <div class="world-row" key={w.number}>
              <span class="world-row__name">{w.number}. {w.title}</span>
              <ProgressBar value={done / w.levels.length} label={`Monde ${w.number} : ${done} niveaux sur ${w.levels.length}`} color={w.color} />
              <span class="world-row__count">{done}/{w.levels.length}</span>
            </div>
          );
        })}
      </section>
      <p class="muted small center">Statistiques détaillées, badges et garde-robe de Tora : bientôt.</p>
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
