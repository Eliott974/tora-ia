import { useEffect, useState } from 'preact/hooks';
import { useSave } from '../lib/store';
import { WORLDS, BUILT_LEVELS } from '../lib/content';
import { isWorldUnlocked, levelId, levelState, nextLevel, type LevelState } from '../lib/progress';
import { Tiger } from '../components/Tiger';
import { Icon } from '../components/Icon';
import { TopStats } from '../components/TopStats';
import { go } from '../app';
import { diffDays, localDay } from '../lib/dates';
import { dueIds } from '../lib/leitner';
import { inkOn, lockedColor } from '../lib/color';
import { streakAtRisk } from '../lib/reminder';
import { plural } from '../lib/typo';
import { ProgressBar } from '../components/ui';

// Décalage horizontal des pastilles pour dessiner un chemin sinueux.
const OFFSETS = [0, 52, 84, 52, 0, -52, -84, -52];

const STATE_LABEL: Record<LevelState, string> = {
  locked: 'verrouillé', available: 'disponible', completed: 'terminé', perfect: 'parfait',
};

export function MapScreen() {
  const save = useSave();
  const [toast, setToast] = useState<string | null>(null);
  const next = nextLevel(save, WORLDS, BUILT_LEVELS);
  const finished = [...BUILT_LEVELS].every((id) => save.levels[id]?.completed);
  const hasProgress = Object.keys(save.levels).length > 0;
  const lastExport = save.lastExportAt ? new Date(save.lastExportAt) : null;
  const exportOld =
    hasProgress && (!lastExport || Number.isNaN(lastExport.getTime()) || diffDays(localDay(lastExport), localDay()) >= 7);

  // Défile jusqu'au prochain niveau seulement s'il est hors de l'écran :
  // sinon on garde le haut de la carte (série, objectif du jour, défi, révisions).
  useEffect(() => {
    const node = next ? document.getElementById(`node-${next}`) : null;
    if (!node) return;
    const r = node.getBoundingClientRect();
    const limit = window.innerHeight - 96; // au-dessus de la barre d'onglets
    if (r.bottom <= limit) return;
    if (r.top < window.innerHeight * 2) window.scrollBy(0, r.bottom - limit + 12); // juste assez pour le voir
    else node.scrollIntoView({ block: 'center' });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <div class="map">
      <h1 class="sr-only">Parcours</h1>
      <TopStats />
      {exportOld && (
        <a class="banner banner--warn banner--link" href="#/reglages">
          <Icon name="download" />
          <span>Pense à exporter ta sauvegarde : iOS peut effacer les données d'une appli web.</span>
        </a>
      )}
      <Today />
      {finished && (
        <section class="map__done" aria-labelledby="done-title">
          <Tiger size={84} outfit={10} mood="fete" fur={save.cosmetics.equipped.fur} accessory={save.cosmetics.equipped.accessory} animate={false} decorative />
          <div>
            <h2 id="done-title">Parcours terminé !</h2>
            <p>Les 10 mondes sont à toi. Pour ne rien oublier : le défi du jour, les révisions, et tes niveaux à rejouer sans faute.</p>
          </div>
        </section>
      )}
      {WORLDS.map((w) => {
        const unlocked = isWorldUnlocked(save, WORLDS, w.number);
        const banner = unlocked ? w.color : lockedColor(w.color);
        const done = w.levels.filter((_, i) => save.levels[levelId(w.number, i + 1)]?.completed).length;
        return (
          <section class={`world ${unlocked ? '' : 'world--locked'}`} key={w.number} aria-labelledby={`w${w.number}`}>
            <header class="world__banner" style={{ '--world': banner, '--world-ink': inkOn(banner) }}>
              <div class="world__text">
                <span class="world__num">Monde {w.number}</span>
                <h2 id={`w${w.number}`}>{w.title}</h2>
                <span class="world__sub">{w.subtitle}</span>
                <span class="world__count">{done} / {w.levels.length} niveaux</span>
              </div>
              <Tiger size={84} outfit={w.number} mood={unlocked ? 'content' : 'reflexion'} fur={save.cosmetics.equipped.fur} animate={false} decorative />
              {!unlocked && (
                <span class="world__lock">
                  <Icon name="lock" size={18} /> Réussis le boss du monde {w.number - 1}
                </span>
              )}
            </header>
            <ol class="path">
              {w.levels.map((title, i) => {
                const n = i + 1;
                const id = levelId(w.number, n);
                const state = levelState(save, WORLDS, w.number, n);
                const built = BUILT_LEVELS.has(id);
                const boss = n === w.levels.length;
                const isNext = id === next;
                const icon = state === 'locked' ? 'lock' : boss ? 'crown' : state === 'perfect' ? 'star' : state === 'completed' ? 'check' : 'play';
                const onClick = () => {
                  if (state === 'locked') setToast(boss ? 'Termine tous les niveaux du monde pour affronter le boss.' : 'Termine le niveau précédent pour débloquer celui-ci.');
                  else if (!built) setToast('Ce niveau arrive bientôt.');
                  else go(`/niveau/${id}`);
                };
                return (
                  <li key={id} class={`path__item ${isNext ? 'path__item--next' : ''}`} style={{ transform: `translateX(${OFFSETS[i % OFFSETS.length]}px)` }}>
                    {isNext && <span class="path__start" aria-hidden="true">Commencer</span>}
                    <button
                      id={`node-${id}`}
                      class={`node node--${state} ${boss ? 'node--boss' : ''} ${isNext ? 'node--next' : ''} ${built ? '' : 'node--soon'}`}
                      style={{ '--world': w.color, '--world-ink': inkOn(w.color) }}
                      onClick={onClick}
                      aria-label={`Monde ${w.number}, niveau ${n} : ${title}, ${STATE_LABEL[state]}${built ? '' : ', bientôt disponible'}`}
                    >
                      <Icon name={icon} size={boss ? 34 : 30} />
                    </button>
                    <span class="node__title">{title}</span>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
      <p class="map__end">Fin du parcours : {WORLDS.length} mondes, {BUILT_LEVELS.size} niveaux.</p>
      {toast && <div class="toast" role="status">{toast}</div>}
    </div>
  );
}

function Today() {
  const save = useSave();
  const today = localDay();
  const minutes = Math.floor((save.player.activeSecondsByDay[today] ?? 0) / 60);
  const goal = save.settings.dailyGoalMin;
  const reached = save.stats.goalMetDays.includes(today);
  const due = dueIds(save.answers, today).length;
  const challenge = save.stats.dailyChallenges[today];
  const risk = streakAtRisk(save);
  return (
    <section class="today" aria-labelledby="today-title">
      <h2 id="today-title" class="sr-only">Aujourd'hui</h2>
      <div class="today__goal">
        <span class="today__label"><Icon name="target" size={18} /> Objectif du jour</span>
        <ProgressBar value={Math.min(1, minutes / goal)} label={`Objectif du jour : ${minutes} minutes sur ${goal}`} color={reached ? '#2fb768' : undefined} />
        <span class="today__value">{reached ? <><Icon name="check" size={16} /> atteint</> : `${minutes} / ${goal} min`}</span>
      </div>
      <div class="today__actions">
        <button class={`today__btn ${challenge !== undefined ? 'is-done' : ''}`} onClick={() => go('/defi')}>
          <Icon name={challenge !== undefined ? 'check' : 'star'} size={22} />
          <span><b>Défi du jour</b><small>{challenge !== undefined ? `Relevé : ${challenge}/5` : '5 questions · +30 XP'}</small></span>
        </button>
        <button class={`today__btn ${due ? 'has-due' : 'is-done'}`} onClick={() => go('/revisions')}>
          <Icon name="refresh" size={22} />
          <span><b>Révisions</b><small>{due ? `${due} à revoir` : 'À jour'}</small></span>
        </button>
      </div>
      {risk > 0 && (
        <p class="today__risk" role="status">
          <Icon name="flame" size={20} /> Ta série de {risk} {plural(risk, 'jour', 'jours')} t'attend : une seule partie suffit.
        </p>
      )}
      {save.chests > 0 && (
        <button class="today__chest" onClick={() => go('/garde-robe')}>
          <Icon name="chest" size={22} /> {save.chests > 1 ? `${save.chests} coffres à ouvrir` : '1 coffre à ouvrir'}
        </button>
      )}
    </section>
  );
}
