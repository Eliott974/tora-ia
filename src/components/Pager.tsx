// Pages à balayer : le contenu est découpé selon la hauteur réelle de l'écran, sans jamais défiler vers le bas.
// Principe : une « colonne » CSS par page. Le navigateur y répartit les blocs lui-même, quelle que soit
// la taille du texte ; on ne fait que glisser d'une colonne à l'autre.
import type { ComponentChildren } from 'preact';
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Ref } from 'preact';
import { playFx } from '../lib/fx';
import { isBackless } from '../lib/route';
import { Icon } from './Icon';

/** Espace entre deux pages (identique à `column-gap` dans la feuille de style). */
export const PAGE_GAP = 32;
const SWIPE_MIN = 45;
/** Après un changement de page par un bouton, une seconde tape immédiate au même endroit ne doit pas en déclencher un autre.
 *  Ne concerne jamais le balayage : on touche souvent « Continuer » juste après avoir lâché la page. */
const TAP_GUARD = 350;
const EDGE = 24; // dans Safari, le bord gauche est réservé au geste « retour » d'iOS

export interface PagerState { page: number; pages: number; last: boolean; seenAll: boolean; next: () => void; prev: () => void }
export interface PagerHandle { show: (el: Element | null | undefined) => void; go: (page: number) => void; pageCount: () => number }

export const pageCountFor = (scrollWidth: number, width: number, gap = PAGE_GAP): number =>
  width > 0 ? Math.max(1, Math.round((scrollWidth + gap) / (width + gap))) : 1;

interface Props {
  children: ComponentChildren;
  footer?: (p: PagerState) => ComponentChildren;
  /** Petits liens de part et d'autre des points (ex. « Passer »). */
  left?: (p: PagerState) => ComponentChildren;
  right?: (p: PagerState) => ComponentChildren;
  /** Zone fixe sous les pages (ex. les mots à placer d'un texte à trous). */
  dockRef?: Ref<HTMLDivElement>;
  handle?: Ref<PagerHandle>;
}

export function Pager({ children, footer, left, right, dockRef, handle }: Props) {
  const view = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [seen, setSeen] = useState(0);
  const pageRef = useRef(0);
  const pagesRef = useRef(1);
  const placedStep = useRef(0);
  const turnedAt = useRef(Date.now());
  const flips = useRef({ since: 0, n: 0 });

  const step = () => (track.current?.clientWidth ?? 0) + PAGE_GAP;
  const place = (dx = 0, live = false) => {
    const t = track.current;
    if (!t) return;
    placedStep.current = step();
    t.style.transition = live ? 'none' : '';
    t.style.transform = `translate3d(${-pageRef.current * step() + dx}px,0,0)`;
  };
  const go = (n: number, swiped = false) => {
    const to = Math.max(0, Math.min(pagesRef.current - 1, n));
    const moved = to !== pageRef.current;
    pageRef.current = to;
    setPage(to);
    setSeen((s) => Math.max(s, to));
    place();
    if (moved) {
      turnedAt.current = swiped ? 0 : Date.now();
      playFx('page');
    }
  };
  const measure = () => {
    const t = track.current;
    if (!t) return;
    let n = pageCountFor(t.scrollWidth, t.clientWidth);
    if (n !== pagesRef.current) {
      // Garde-fou : si le nombre de pages oscille (mise en page qui dépendrait de la page affichée),
      // on garde le plus grand au lieu de boucler sans fin.
      const now = Date.now();
      if (now - flips.current.since > 250) flips.current = { since: now, n: 0 };
      if (++flips.current.n > 8) n = Math.max(n, pagesRef.current);
    }
    pagesRef.current = n;
    setPages(n);
    const clamped = pageRef.current > n - 1;
    if (clamped) {
      pageRef.current = n - 1;
      setPage(n - 1);
    }
    // Ne replacer que si nécessaire, sinon l'animation de changement de page serait coupée.
    if (clamped || placedStep.current !== step()) place(0, true);
  };
  const show = (el: Element | null | undefined) => {
    const t = track.current;
    if (view.current) view.current.scrollLeft = 0;
    const r = el?.getClientRects()[0];
    if (!t || !r || !t.contains(el!)) return;
    measure();
    go(Math.floor((r.left - t.getBoundingClientRect().left + 1) / step()));
  };
  useImperativeHandle(handle, () => ({ show, go: (n) => go(n), pageCount: () => (measure(), pagesRef.current) }), []);

  useLayoutEffect(measure);
  useEffect(() => {
    const t = track.current!;
    const ro = new ResizeObserver(measure); // rotation, clavier, taille du texte, zone fixe qui change
    ro.observe(t);
    const mo = new MutationObserver(measure);
    mo.observe(t, { childList: true, subtree: true, characterData: true });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, []);

  // Balayage au doigt.
  const drag = useRef<{ x: number; y: number; dx: number; on: boolean } | null>(null);
  const swallowClickUntil = useRef(0);
  const start = (e: TouchEvent) => {
    swallowClickUntil.current = 0; // nouveau toucher : c'est une vraie tape, pas la fin du balayage précédent
    if (drag.current?.on) place(); // un second doigt annule le balayage en cours
    const p = e.touches[0];
    drag.current = e.touches.length === 1 && p.clientX > (isBackless() ? 0 : EDGE) ? { x: p.clientX, y: p.clientY, dx: 0, on: false } : null;
  };
  const move = (e: TouchEvent) => {
    const d = drag.current;
    if (!d) return;
    d.dx = e.touches[0].clientX - d.x;
    const dy = e.touches[0].clientY - d.y;
    if (!d.on && Math.abs(d.dx) > 10 && Math.abs(d.dx) > Math.abs(dy)) d.on = true;
    if (!d.on) return;
    if (e.cancelable) e.preventDefault(); // le geste est à nous : iOS ne doit pas y voir aussi un défilement
    const blocked = (d.dx > 0 && pageRef.current === 0) || (d.dx < 0 && pageRef.current === pagesRef.current - 1);
    place(blocked ? d.dx / 4 : d.dx, true);
  };
  const end = (e: TouchEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.on) return;
    swallowClickUntil.current = Date.now() + 350; // un balayage ne doit pas choisir une réponse
    go(e.type === 'touchcancel' || Math.abs(d.dx) < SWIPE_MIN ? pageRef.current : pageRef.current + (d.dx < 0 ? 1 : -1), true);
  };

  const state: PagerState = {
    page, pages, last: page >= pages - 1, seenAll: seen >= pages - 1,
    next: () => go(pageRef.current + 1), prev: () => go(pageRef.current - 1),
  };
  const guardTap = (e: MouseEvent) => {
    if (!e.isTrusted || Date.now() - turnedAt.current >= TAP_GUARD) return;
    e.stopPropagation();
    e.preventDefault();
  };
  return (
    <div class="pager">
      <div
        class="pager__view"
        ref={view}
        onTouchStart={start}
        onTouchMove={move}
        onTouchEnd={end}
        onTouchCancel={end}
        onClickCapture={(e) => {
          if (Date.now() < swallowClickUntil.current) {
            e.stopPropagation();
            e.preventDefault();
          }
        }}
        onFocusCapture={(e) => show(e.target as Element)}
        onScroll={() => {
          // Le navigateur (VoiceOver, par exemple) fait parfois défiler la zone pour montrer un texte :
          // on tourne alors la page correspondante.
          const v = view.current;
          if (!v) return;
          const jump = Math.round(v.scrollLeft / step());
          v.scrollLeft = v.scrollTop = 0;
          if (jump) go(pageRef.current + jump);
        }}
      >
        <div class="pager__track" ref={track}>{children}</div>
      </div>
      <div class="pager__dock" ref={dockRef} />
      <div class="pager__bar" onClickCapture={guardTap}>
        <span class="pager__side">{left?.(state)}</span>
        {pages > 1 && (
          <span class="pager__dots" role="status">
            <span class="sr-only">Page {page + 1} sur {pages}</span>
            {Array.from({ length: pages }, (_, i) => <i key={i} aria-hidden="true" class={i === page ? 'is-on' : ''} />)}
          </span>
        )}
        <span class="pager__side pager__side--right">{right?.(state)}</span>
      </div>
      {footer && (
        <div class="pager__footer" onClickCapture={guardTap}>
          {page > 0 && (
            <button class="btn pager__back" onClick={state.prev} aria-label="Page précédente"><Icon name="back" /></button>
          )}
          {footer(state)}
        </div>
      )}
    </div>
  );
}
