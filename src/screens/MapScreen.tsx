import { useEffect, useState } from 'preact/hooks';
import { useSave } from '../lib/store';
import { WORLDS, BUILT_LEVELS } from '../lib/content';
import { isWorldUnlocked, levelId, levelState, nextLevel, type LevelState } from '../lib/progress';
import { Tiger } from '../components/Tiger';
import { Icon } from '../components/Icon';
import { TopStats } from '../components/TopStats';
import { go } from '../app';
import { diffDays, localDay } from '../lib/dates';

// Décalage horizontal des pastilles pour dessiner un chemin sinueux.
const OFFSETS = [0, 52, 84, 52, 0, -52, -84, -52];

const STATE_LABEL: Record<LevelState, string> = {
  locked: 'verrouillé', available: 'disponible', completed: 'terminé', perfect: 'parfait',
};

export function MapScreen() {
  const save = useSave();
  const [toast, setToast] = useState<string | null>(null);
  const next = nextLevel(save, WORLDS, BUILT_LEVELS);
  const hasProgress = Object.keys(save.levels).length > 0;
  const lastExport = save.lastExportAt ? new Date(save.lastExportAt) : null;
  const exportOld =
    hasProgress && (!lastExport || Number.isNaN(lastExport.getTime()) || diffDays(localDay(lastExport), localDay()) >= 7);

  useEffect(() => {
    if (next) document.getElementById(`node-${next}`)?.scrollIntoView({ block: 'center' });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <div class="map">
      <TopStats />
      {exportOld && (
        <a class="banner banner--warn banner--link" href="#/reglages">
          <Icon name="download" />
          <span>Pense à exporter ta sauvegarde : iOS peut effacer les données d'une appli web.</span>
        </a>
      )}
      {WORLDS.map((w) => {
        const unlocked = isWorldUnlocked(save, WORLDS, w.number);
        const done = w.levels.filter((_, i) => save.levels[levelId(w.number, i + 1)]?.completed).length;
        return (
          <section class={`world ${unlocked ? '' : 'world--locked'}`} key={w.number} aria-labelledby={`w${w.number}`}>
            <header class="world__banner" style={{ '--world': w.color }}>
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
                      style={{ '--world': w.color }}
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
      <p class="map__end">D'autres niveaux arrivent au fil des mises à jour.</p>
      {toast && <div class="toast" role="status">{toast}</div>}
    </div>
  );
}
