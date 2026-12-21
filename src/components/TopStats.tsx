import { useSave } from '../lib/store';
import { Icon } from './Icon';
import { playerLevel } from '../lib/xp';

export function TopStats() {
  const save = useSave();
  const { xp, freezes, streak } = save.player;
  return (
    <div class="topstats" aria-label="Tes compteurs">
      <span class="stat stat--flame" title="Série de jours">
        <Icon name="flame" /> <b>{streak.current}</b>
        <span class="sr-only"> jours de série</span>
      </span>
      <span class="stat stat--xp" title="Expérience">
        <Icon name="bolt" /> <b>{xp}</b>
        <span class="sr-only"> XP, niveau {playerLevel(xp)}</span>
      </span>
      <span class="stat stat--freeze" title="Gels de série">
        <Icon name="snow" /> <b>{freezes}</b>
        <span class="sr-only"> gels de série</span>
      </span>
    </div>
  );
}
