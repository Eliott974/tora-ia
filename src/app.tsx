import { useEffect, useState } from 'preact/hooks';
import { useSave, getStorageError, isLoaded, isWriteBlocked } from './lib/store';
import { isIos, isStandalone } from './lib/platform';
import { MapScreen } from './screens/MapScreen';
import { LevelScreen } from './screens/LevelScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { Mesure } from './screens/Mesure';
import { Gallery } from './screens/Gallery';
import { ReviewScreen } from './screens/ReviewScreen';
import { ChallengeScreen } from './screens/ChallengeScreen';
import { BadgesScreen } from './screens/BadgesScreen';
import { WardrobeScreen } from './screens/WardrobeScreen';
import { Icon } from './components/Icon';

import { parseHash, type Route } from './lib/route';
export { go } from './lib/route';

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

export function App({ updateReady }: { updateReady: (() => Promise<void>) | null }) {
  const save = useSave();
  const route = useRoute();
  const { theme, textScale, reducedMotion } = save.settings;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.text = String(textScale);
    root.dataset.motion = reducedMotion ? 'reduced' : 'auto';
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => {
      const dark = theme === 'sombre' || (theme === 'auto' && mq.matches);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#121212' : '#FFFFFF');
    };
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, [theme, textScale, reducedMotion]);

  if (!isLoaded()) return <div class="loading" aria-busy="true">Chargement…</div>;
  const storageError = getStorageError();
  const inLevel = route.name === 'level' || route.name === 'review' || route.name === 'challenge' || (import.meta.env.DEV && route.name === 'mesure');
  const profileTab = route.name === 'profile' || route.name === 'badges' || route.name === 'wardrobe';

  const showUpdate = !!updateReady && !inLevel;
  const notice = showUpdate || !!storageError;

  return (
    <div class={`app ${inLevel ? 'app--level' : ''}`}>
      {/* Épinglés à l'écran : la carte défile toute seule, un bandeau en haut de page passerait inaperçu. */}
      {notice && (
        <div class="notices">
          {storageError && (
            <div class="banner banner--error" role="alert">
              <span>{storageError}</span>
              {/* Écriture impossible : la progression récente n'existe qu'en mémoire, relancer l'effacerait. */}
              {isWriteBlocked()
                ? <button class="btn btn--small" onClick={() => window.location.reload()}>Relancer</button>
                : route.name !== 'settings' && !inLevel && <a class="btn btn--small" href="#/reglages">Exporter</a>}
            </div>
          )}
          {showUpdate && (
            <div class="banner banner--info" role="status">
              <span>Une nouvelle version de Tora est prête.</span>
              <button class="btn btn--small" onClick={() => void updateReady!()}>Mettre à jour</button>
            </div>
          )}
        </div>
      )}
      {route.name === 'map' && isIos() && !isStandalone() && (
        <section class="banner banner--warn" aria-label="Installer l'appli">
          <span>
            Installe Tora sur ton écran d'accueil (menu de la barre d'adresse → Partager → « Sur l'écran d'accueil », parfois caché sous la flèche
            du bas). Attention : la progression faite dans Safari n'est pas reprise par l'appli installée.
          </span>
        </section>
      )}
      <main class="screen">
        {route.name === 'map' && <MapScreen />}
        {route.name === 'level' && <LevelScreen key={route.id} id={route.id} />}
        {route.name === 'profile' && <ProfileScreen />}
        {route.name === 'settings' && <SettingsScreen />}
        {route.name === 'review' && <ReviewScreen />}
        {route.name === 'challenge' && <ChallengeScreen />}
        {route.name === 'badges' && <BadgesScreen />}
        {route.name === 'wardrobe' && <WardrobeScreen />}
        {import.meta.env.DEV && route.name === 'gallery' && <Gallery />}
        {import.meta.env.DEV && route.name === 'mesure' && <Mesure />}
      </main>
      {!inLevel && (
        <nav class="tabbar" aria-label="Navigation principale">
          <TabLink href="#/" icon="map" label="Parcours" active={route.name === 'map'} />
          <TabLink href="#/profil" icon="user" label="Profil" active={profileTab} />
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
