// Écran de fin de partie : score, XP, série, objectif du jour, coffres, gels, badges.
import { useEffect, useRef } from 'preact/hooks';
import type { SessionSummary } from '../lib/session';
import type { SessionTally } from '../lib/xp';
import { getSave } from '../lib/store';
import { Tiger, type Mood } from './Tiger';
import { Icon } from './Icon';
import { Pager } from './Pager';
import { Confetti } from './Confetti';
import { playFx } from '../lib/fx';
import { go } from '../lib/route';

interface Props {
  title: string;
  message: string;
  outfit?: number;
  tally: SessionTally;
  summary: SessionSummary;
  wrongCount: number;
  onReplayErrors?: () => void;
}

export function EndScreen({ title, message, outfit = 0, tally, summary, wrongCount, onReplayErrors }: Props) {
  const save = getSave();
  const score = tally.total ? tally.correct / tally.total : 0;
  const mood: Mood = summary.bossFailed ? 'encourage' : score === 1 ? 'fete' : score >= 0.6 ? 'content' : 'encourage';
  const { streak } = summary;
  const title_ = useRef<HTMLHeadingElement>(null);
  const party = !summary.bossFailed && (score >= 0.8 || summary.goalReachedNow || summary.badges.length > 0);
  useEffect(() => {
    title_.current?.focus({ preventScroll: true });
    playFx(party ? 'win' : 'end');
  }, []);
  return (
    <div class="end">
      {party && <Confetti />}
      <Pager
        footer={(p) => p.last
          ? <button class="btn btn--primary btn--block" onClick={() => go('/')}>Continuer</button>
          : <button class="btn btn--primary btn--block" onClick={p.next}>Suite <Icon name="arrow" /></button>}
      >
      <Tiger size={120} outfit={outfit} mood={mood} fur={save.cosmetics.equipped.fur} accessory={save.cosmetics.equipped.accessory} />
      <h1 ref={title_} tabIndex={-1} class="end__title">{title}</h1>
      <p class="lead">{message}</p>
      <div class="end__stats">
        <div class="end__stat">
          <Icon name="target" />
          <b>{Math.round(score * 100)} %</b>
          <span>{tally.correct} / {tally.total} justes</span>
        </div>
        <div class="end__stat end__stat--xp">
          <Icon name="bolt" />
          <b>+{summary.xpTotal} XP</b>
          <span>{summary.replayHalved ? 'rejoué : moitié des XP' : 'gagnés'}</span>
        </div>
        <div class="end__stat">
          <Icon name="flame" />
          <b>×{tally.bestCombo}</b>
          <span>meilleur combo</span>
        </div>
      </div>

      {streak.extended && (
        <div class="reward reward--streak" role="status">
          <Icon name="flame" size={30} />
          <div>
            <b>Série : {save.player.streak.current} jour{save.player.streak.current > 1 ? 's' : ''}</b>
            <span>
              {streak.freezesUsed > 0
                ? `${streak.freezesUsed} gel${streak.freezesUsed > 1 ? 's' : ''} de série t'${streak.freezesUsed > 1 ? 'ont' : 'a'} protégé.`
                : streak.broken
                  ? 'Nouvelle série lancée. Ton record est conservé.'
                  : save.player.streak.current === save.player.streak.best && save.player.streak.current > 1
                    ? 'Nouveau record !'
                    : 'Reviens demain pour la prolonger.'}
            </span>
          </div>
        </div>
      )}
      {summary.goalReachedNow && (
        <div class="reward reward--goal" role="status">
          <Icon name="target" size={30} />
          <div><b>Objectif du jour atteint !</b><span>Un coffre t'attend.</span></div>
        </div>
      )}
      {summary.chestsEarned > (summary.goalReachedNow ? 1 : 0) && (
        <div class="reward reward--chest" role="status">
          <Icon name="chest" size={30} />
          <div><b>Coffre de boss gagné !</b><span>Ouvre-le dans la garde-robe de Tora.</span></div>
        </div>
      )}
      {summary.freezesGranted > 0 && (
        <div class="reward reward--freeze" role="status">
          <Icon name="snow" size={30} />
          <div><b>+{summary.freezesGranted} gel{summary.freezesGranted > 1 ? 's' : ''} de série</b><span>{summary.freezesGranted > 1 ? 'Ils protégeront' : 'Il protégera'} ta série si tu manques un jour.</span></div>
        </div>
      )}
      {summary.badges.length > 0 && (
        <div class="reward reward--badge" role="status">
          <Icon name="star" size={30} />
          <div>
            <b>{summary.badges.length > 1 ? 'Nouveaux badges !' : 'Nouveau badge !'}</b>
            <span>{summary.badges.map((b) => b.title).join(' · ')}</span>
          </div>
        </div>
      )}

      {summary.xpLines.length > 0 && (
        <ul class="xp-detail" aria-label="Détail des XP">
          {summary.xpLines.map((l) => <li key={l.label}><span>{l.label}</span><b>{l.xp}</b></li>)}
          {summary.replayHalved && <li><span>Déjà fait</span><b>÷ 2</b></li>}
        </ul>
      )}
      {/* Dans les pages, pas dans le pied : la hauteur du pied ne doit pas dépendre de la page affichée. */}
      {((onReplayErrors && wrongCount > 0) || save.chests > 0) && (
        <div class="end__actions keep">
          {onReplayErrors && wrongCount > 0 && (
            <button class="btn btn--block" onClick={onReplayErrors}>
              <Icon name="refresh" /> Rejouer mes erreurs ({wrongCount})
            </button>
          )}
          {save.chests > 0 && (
            <button class="btn btn--block" onClick={() => go('/garde-robe')}>
              <Icon name="chest" /> Ouvrir {save.chests > 1 ? `mes ${save.chests} coffres` : 'mon coffre'}
            </button>
          )}
        </div>
      )}
      </Pager>
    </div>
  );
}
