import { useEffect, useState } from 'preact/hooks';
import { useSave, getStorageError, isLoaded } from './lib/store';
import { MapScreen } from './screens/MapScreen';
import { LevelScreen } from './screens/LevelScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { Icon } from './components/Icon';

export type Route = { name: 'map' } | { name: 'level'; id: string } | { name: 'profile' } | { name: 'settings' };

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#\/?/, '');
  const m = /^niveau\/(m\d{2}-n\d{2})$/.exec(h);
  if (m) return { name: 'level', id: m[1] };
  if (h === 'profil') return { name: 'profile' };
  if (h === 'reglages') return { name: 'settings' };
  return { name: 'map' };
}

export function go(path: string): void {
  window.location.hash = path;
}

function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export function App({ updateReady }: { updateReady: (() => void) | null }) {
  const save = useSave();
  const route = useRoute();
  const { theme, textScale, reducedMotion } = save.settings;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.text = String(textScale);
    root.dataset.motion = reducedMotion ? 'reduced' : 'auto';
    const dark = theme === 'sombre' || (theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#121212' : '#FFFFFF');
  }, [theme, textScale, reducedMotion]);

  if (!isLoaded()) return <div class="loading" aria-busy="true">Chargement…</div>;
  const storageError = getStorageError();
  const inLevel = route.name === 'level';

  return (
    <div class={`app ${inLevel ? 'app--level' : ''}`}>
      {updateReady && (
        <div class="banner banner--info" role="status">
          <span>Une nouvelle version de Tora est prête.</span>
          <button class="btn btn--small" onClick={updateReady}>Mettre à jour</button>
        </div>
      )}
      {storageError && (
        <div class="banner banner--error" role="alert">
          Ta progression ne peut pas être enregistrée sur cet appareil ({storageError}). Exporte une sauvegarde depuis les Réglages.
        </div>
      )}
      <main class="screen">
        {route.name === 'map' && <MapScreen />}
        {route.name === 'level' && <LevelScreen key={route.id} id={route.id} />}
        {route.name === 'profile' && <ProfileScreen />}
        {route.name === 'settings' && <SettingsScreen />}
      </main>
      {!inLevel && (
        <nav class="tabbar" aria-label="Navigation principale">
          <TabLink href="#/" icon="map" label="Parcours" active={route.name === 'map'} />
          <TabLink href="#/profil" icon="user" label="Profil" active={route.name === 'profile'} />
          <TabLink href="#/reglages" icon="gear" label="Réglages" active={route.name === 'settings'} />
        </nav>
      )}
    </div>
  );
}

function TabLink({ href, icon, label, active }: { href: string; icon: string; label: string; active: boolean }) {
  return (
    <a class={`tabbar__item ${active ? 'is-active' : ''}`} href={href} aria-current={active ? 'page' : undefined}>
      <Icon name={icon} size={26} />
      <span>{label}</span>
    </a>
  );
}
