// Garde-robe de Tora : coffres à ouvrir, pelages et accessoires à équiper.
import { useState } from 'preact/hooks';
import { useSave, update, flush, getSave } from '../lib/store';
import { COSMETICS, equip, openChest, type ChestReward } from '../lib/chests';
import { unlockBadges } from '../lib/badges';
import { grantFreezes } from '../lib/streak';
import { Tiger, FURS } from '../components/Tiger';
import { Icon } from '../components/Icon';
import { playFx } from '../lib/fx';
import { go } from '../lib/route';

export function WardrobeScreen() {
  const save = useSave();
  const [reward, setReward] = useState<ChestReward | null>(null);
  const eq = save.cosmetics.equipped;

  const open = () => {
    const r = openChest(getSave());
    if (!r) return;
    update(() => unlockBadges(grantFreezes(r.save).save, new Date()).save);
    void flush();
    setReward(r.reward);
    playFx('chest');
  };

  const furs = ['fur-orange', ...COSMETICS.filter((c) => c.kind === 'fur').map((c) => c.id)];
  const accs = COSMETICS.filter((c) => c.kind === 'accessory');
  const owned = (id: string) => id === 'fur-orange' || save.cosmetics.owned.includes(id);

  return (
    <div class="wardrobe">
      <button class="icon-btn" onClick={() => go('/profil')} aria-label="Retour au profil"><Icon name="back" /></button>
      <h1>Garde-robe de Tora</h1>
      <div class="wardrobe__hero">
        <Tiger size={160} mood={reward ? 'fete' : 'content'} fur={eq.fur} accessory={eq.accessory} key={reward ? 'r' : 'n'} />
      </div>

      <section class="panel chest-panel">
        <h2><Icon name="chest" /> Coffres</h2>
        {reward && (
          <p class="reward reward--chest" role="status">
            <Icon name="star" size={26} />
            <span>{reward.kind === 'cosmetic' ? <>Tu as gagné : <b>{reward.label}</b> !</> : <>Tout est déjà débloqué : <b>+{reward.amount} XP</b>.</>}</span>
          </p>
        )}
        {save.chests > 0 ? (
          <button class="btn btn--primary btn--block" onClick={open}>
            Ouvrir un coffre ({save.chests})
          </button>
        ) : (
          <p class="muted">Gagne des coffres en atteignant ton objectif quotidien et en battant les boss.</p>
        )}
      </section>

      <section class="panel">
        <h2>Pelage</h2>
        <div class="swatches" role="radiogroup" aria-label="Pelage">
          {furs.map((id) => (
            <button
              key={id}
              class={`swatch ${eq.fur === id ? 'is-on' : ''}`}
              role="radio"
              aria-checked={eq.fur === id}
              disabled={!owned(id)}
              onClick={() => update((s) => equip(s, id === 'fur-orange' ? null : id, 'fur'))}
            >
              <Tiger size={56} fur={id} animate={false} decorative />
              <span>{owned(id) ? FURS[id].label : 'À gagner'}</span>
              {!owned(id) && <Icon name="lock" size={16} />}
            </button>
          ))}
        </div>
      </section>

      <section class="panel">
        <h2>Accessoire</h2>
        <div class="swatches" role="radiogroup" aria-label="Accessoire">
          <button class={`swatch ${eq.accessory === null ? 'is-on' : ''}`} role="radio" aria-checked={eq.accessory === null} onClick={() => update((s) => equip(s, null, 'accessory'))}>
            <Tiger size={56} fur={eq.fur} animate={false} decorative />
            <span>Aucun</span>
          </button>
          {accs.map((a) => (
            <button
              key={a.id}
              class={`swatch ${eq.accessory === a.id ? 'is-on' : ''}`}
              role="radio"
              aria-checked={eq.accessory === a.id}
              disabled={!owned(a.id)}
              onClick={() => update((s) => equip(s, a.id, 'accessory'))}
            >
              <Tiger size={56} fur={eq.fur} accessory={owned(a.id) ? a.id : null} animate={false} decorative />
              <span>{owned(a.id) ? a.label : 'À gagner'}</span>
              {!owned(a.id) && <Icon name="lock" size={16} />}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
