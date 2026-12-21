import { useSave } from '../lib/store';
import { BADGES } from '../lib/badges';
import { Icon } from '../components/Icon';
import { go } from '../lib/route';

export function BadgesScreen() {
  const save = useSave();
  const got = BADGES.filter((b) => save.badges[b.id]).length;
  return (
    <div class="badges">
      <button class="icon-btn" onClick={() => go('/profil')} aria-label="Retour au profil"><Icon name="back" /></button>
      <h1>Badges</h1>
      <p class="muted">{got} / {BADGES.length} obtenus</p>
      <ul class="badge-grid">
        {BADGES.map((b) => {
          const at = save.badges[b.id];
          return (
            <li key={b.id} class={`badge ${at ? 'is-got' : 'is-locked'}`}>
              <span class="badge__icon" aria-hidden="true"><Icon name={at ? b.icon : 'lock'} size={26} /></span>
              <b>{b.title}</b>
              <span class="badge__desc">{b.description}</span>
              <span class="sr-only">{at ? 'Obtenu.' : 'Pas encore obtenu.'}</span>
              {at && <span class="badge__date">{new Date(at).toLocaleDateString('fr-FR')}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
