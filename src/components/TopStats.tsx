import { useSave } from '../lib/store';
import { Icon } from './Icon';
import { playerLevel } from '../lib/xp';
import { displayedStreak } from '../lib/streak';
import { localDay } from '../lib/dates';

export function TopStats() {
  const save = useSave();
  const { xp, freezes } = save.player;
  const streak = displayedStreak(save, localDay());
  const activeToday = save.player.streak.lastActiveDay === localDay();
  return (
    <div class="topstats" aria-label="Tes compteurs">
      <span class={`stat stat--flame ${activeToday ? 'is-lit' : 'is-pending'}`} title="Série de jours">
        <Icon name="flame" /> <b>{streak}</b>
        <span class="sr-only"> jours de série{activeToday ? ', prolongée aujourd\'hui' : ', pas encore prolongée aujourd\'hui'}</span>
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
