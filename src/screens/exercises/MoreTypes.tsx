// Types d'exercices « interactifs » : remettre dans l'ordre, relier, texte à trous, repère l'erreur.
// Tout se fait au toucher (pas de glisser-déposer), avec des repères textuels en plus des couleurs.
import type { RefObject } from 'preact';
import { createPortal } from 'preact/compat';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Answer } from '../../lib/grade';
import type { ErreurEx, OrdreEx, RelierEx, TrousEx } from '../../lib/types';
import { seededRng, shuffle, shuffleNotIdentity, type Rng } from '../../lib/random';
import type { PagerHandle } from '../../components/Pager';
import { RichText } from '../../components/RichText';
import { Icon } from '../../components/Icon';

type SetAnswer = (a: Answer) => void;

/** Mélange de `items` tel qu'aucun élément ne reste en face de son équivalent dans `reference`. */
export function derangeAgainst<T extends { id: string }>(items: readonly T[], reference: readonly T[], rng: Rng = Math.random): T[] {
  if (items.length < 2) return items.slice();
  for (let tries = 0; tries < 50; tries++) {
    const s = shuffle(items, rng);
    if (s.every((x, i) => x.id !== reference[i].id)) return s;
  }
  // Repli sûr : décalage circulaire de l'ordre de référence.
  return [...reference.slice(1), reference[0]].map((r) => items.find((x) => x.id === r.id)!);
}

interface BodyProps<T> { ex: T; answer: Answer; setAnswer: SetAnswer; checked: boolean }

// ---------------- Remettre dans l'ordre ----------------

export function OrdreBody({ ex, answer, setAnswer, checked }: BodyProps<OrdreEx>) {
  const seq = answer.kind === 'order' ? answer.ids : [];
  const pool = useMemo(() => shuffleNotIdentity(ex.items), [ex.id]);
  const byId = new Map(ex.items.map((i) => [i.id, i]));
  const poolRef = useRef<HTMLDivElement>(null);
  const add = (id: string) => {
    if (checked) return;
    setAnswer({ kind: 'order', ids: [...seq, id] });
    // VoiceOver : le bouton touché disparaît, on place le focus sur l'élément suivant à placer.
    setTimeout(() => (poolRef.current?.querySelector('button') as HTMLElement | null)?.focus({ preventScroll: true }), 0);
  };
  const remove = (id: string) => !checked && setAnswer({ kind: 'order', ids: seq.filter((x) => x !== id) });
  return (
    <>
      <RichText class="question" text={ex.question} />
      <p class="hint">Touche les éléments dans le bon ordre. Touche un élément placé pour le retirer.</p>
      <ol class="order-seq" aria-label="Ta séquence">
        {ex.items.map((_, i) => {
          const id = seq[i];
          // Seule la toute première case vide est montrée : ensuite, la place sert aux éléments à placer.
          if (!checked && i >= Math.max(1, seq.length)) return null;
          const item = id ? byId.get(id) : undefined;
          const ok = checked && id === ex.items[i].id;
          return (
            <li key={i} class={`order-slot ${item ? 'is-filled' : ''} ${checked ? (ok ? 'is-correct' : 'is-wrong') : ''}`}>
              <span class="order-slot__n" aria-hidden="true">{checked ? <Icon name={ok ? 'check' : 'close'} size={16} /> : i + 1}</span>
              {item ? (
                <button class="order-slot__item" onClick={() => remove(item.id)} aria-disabled={checked} aria-label={`Position ${i + 1} : ${item.text}. Toucher pour retirer.`}>
                  <RichText text={item.text} as="span" />
                </button>
              ) : (
                <span class="order-slot__empty">Position {i + 1} sur {ex.items.length}</span>
              )}
              {checked && <span class="sr-only">{ok ? ' (bien placé)' : ' (mal placé)'}</span>}
            </li>
          );
        })}
      </ol>
      {!checked && seq.length < ex.items.length && (
        <div class="chips" role="group" aria-label="Éléments à placer" ref={poolRef}>
          {pool.filter((i) => !seq.includes(i.id)).map((i) => (
            <button key={i.id} class="chip-btn" onClick={() => add(i.id)}>
              <RichText text={i.text} as="span" />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export function OrdreDetails({ ex }: { ex: OrdreEx }) {
  return (
    <div class="feedback__block">
      <h3>Le bon ordre</h3>
      <ol class="plain-list">{ex.items.map((i) => <li key={i.id}><RichText text={i.text} as="span" /></li>)}</ol>
    </div>
  );
}

// ---------------- Relier ----------------

const PAIR_COLORS = ['#2563EB', '#C2410C', '#7C3AED', '#0E9F8E', '#B91C1C', '#CA8A04'];

export function RelierBody({ ex, answer, setAnswer, checked, seed, pager, dock }: BodyProps<RelierEx> & { seed: string; pager: RefObject<PagerHandle | null>; dock: HTMLElement | null }) {
  const pairs = answer.kind === 'match' ? answer.pairs : {};
  const lefts = useMemo(() => shuffle(ex.pairs, seededRng(seed)), [ex.id]);
  const rights = useMemo(() => derangeAgainst(ex.pairs, lefts, seededRng(`${seed}d`)), [ex.id]);
  const [active, setActive] = useState<string | null>(null);
  // Deux colonnes si tout tient sur l'écran ; sinon un terme à la fois, avec toutes les définitions dessous.
  const [oneByOne, setOneByOne] = useState(false);
  useLayoutEffect(() => {
    if (!oneByOne && (pager.current?.pageCount() ?? 1) > 1) {
      setOneByOne(true);
      setActive((a) => a ?? lefts[0].id);
    }
  });
  const numOf = (leftId: string) => lefts.findIndex((p) => p.id === leftId) + 1;
  const leftOfRight = (rightId: string) => Object.keys(pairs).find((l) => pairs[l] === rightId);

  const tapLeft = (id: string) => {
    if (checked) return;
    if (pairs[id] !== undefined) {
      const next = { ...pairs };
      delete next[id];
      setAnswer({ kind: 'match', pairs: next });
      setActive(id);
      return;
    }
    // Toucher le terme déjà sélectionné le laisse sélectionné (pas de désélection surprise).
    setActive(id);
  };
  const tapRight = (id: string) => {
    if (checked) return;
    const owner = leftOfRight(id);
    if (!active) {
      if (owner) {
        const next = { ...pairs };
        delete next[owner];
        setAnswer({ kind: 'match', pairs: next });
        setActive(owner); // on corrige ce terme : il redevient celui à relier
      }
      return;
    }
    const next = { ...pairs };
    if (owner) delete next[owner];
    next[active] = id;
    setAnswer({ kind: 'match', pairs: next });
    // Passe automatiquement au prochain terme non relié.
    setActive(lefts.find((p) => p.id !== active && next[p.id] === undefined)?.id ?? null);
  };

  const rightItem = (p: (typeof rights)[number]) => {
    const owner = leftOfRight(p.id);
    const n = owner ? numOf(owner) : null;
    return (
      <button
        key={p.id}
        class={`match__item match__item--right ${owner ? 'is-paired' : ''}`}
        style={n ? { '--pair': PAIR_COLORS[(n - 1) % PAIR_COLORS.length] } : undefined}
        aria-disabled={checked}
        onClick={() => tapRight(p.id)}
      >
        <span class="match__n" aria-hidden="true">{n ?? '·'}</span>
        <RichText text={p.right} as="span" />
        {n && <span class="sr-only">, reliée au terme {n}</span>}
      </button>
    );
  };

  if (oneByOne && checked) {
    return (
      <>
        <RichText class="question" text={ex.question} />
        {lefts.map((p, i) => {
          const ok = pairs[p.id] === p.id;
          const mine = ex.pairs.find((x) => x.id === pairs[p.id]);
          return (
            <div key={p.id} class={`choice-note ${ok ? 'is-correct' : 'is-wrong'}`}>
              <span class="opt-feedback__mark"><Icon name={ok ? 'check' : 'close'} size={16} /> Paire {i + 1} {ok ? '(juste)' : '(fausse)'}</span>
              <strong><RichText text={p.left} as="span" /></strong>
              {mine && <RichText text={mine.right} />}
            </div>
          );
        })}
      </>
    );
  }
  if (oneByOne) {
    const n = lefts.findIndex((p) => p.id === active) + 1;
    return (
      <>
        <RichText class="question" text={ex.question} />
        <p class="hint">Touche la définition du terme affiché en bas de l'écran.</p>
        <div class="match__col" role="group" aria-label="Définitions">{rights.map(rightItem)}</div>
        {/* Dans la zone fixe : le terme reste visible même si les définitions prennent plusieurs pages. */}
        {dock && createPortal(
          <>
            <div class="match-steps" role="group" aria-label="Termes">
              {lefts.map((p, i) => (
                <button
                  key={p.id}
                  class={`match-steps__n ${active === p.id ? 'is-active' : ''} ${pairs[p.id] !== undefined ? 'is-paired' : ''}`}
                  style={{ '--pair': PAIR_COLORS[i % PAIR_COLORS.length] }}
                  aria-pressed={active === p.id}
                  aria-label={`Terme ${i + 1} : ${p.left}${pairs[p.id] !== undefined ? ', déjà relié' : ''}`}
                  onClick={() => setActive(p.id)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <div class="match-term" aria-live="polite">
              {n > 0 ? <><span aria-hidden="true">{n}. </span><RichText text={lefts[n - 1].left} as="span" /></>
                : 'Tout est relié. Touche un numéro pour corriger.'}
            </div>
          </>,
          dock,
        )}
      </>
    );
  }

  return (
    <>
      <RichText class="question" text={ex.question} />
      <p class="hint">Touche un terme, puis la définition qui lui correspond. Les paires portent le même numéro. Touche une paire pour la défaire.</p>
      <div class="match">
        <div class="match__col" role="group" aria-label="Termes">
          {lefts.map((p) => {
            const n = numOf(p.id);
            const paired = pairs[p.id] !== undefined;
            const ok = checked && pairs[p.id] === p.id;
            return (
              <button
                key={p.id}
                class={`match__item ${active === p.id ? 'is-active' : ''} ${paired ? 'is-paired' : ''} ${checked ? (ok ? 'is-correct' : 'is-wrong') : ''}`}
                style={{ '--pair': PAIR_COLORS[(n - 1) % PAIR_COLORS.length] }}
                aria-pressed={active === p.id}
                aria-disabled={checked}
                onClick={() => tapLeft(p.id)}
              >
                <span class="match__n" aria-hidden="true">{checked ? <Icon name={ok ? 'check' : 'close'} size={14} /> : n}</span>
                <RichText text={p.left} as="span" />
                <span class="sr-only">{paired ? `, relié à la définition ${n}` : ', pas encore relié'}{checked ? (ok ? ' (juste)' : ' (faux)') : ''}</span>
              </button>
            );
          })}
        </div>
        <div class="match__col" role="group" aria-label="Définitions">
          {rights.map(rightItem)}
        </div>
      </div>
    </>
  );
}

export function RelierDetails({ ex }: { ex: RelierEx }) {
  return (
    <div class="feedback__block">
      <h3>Les bonnes paires</h3>
      <ul class="plain-list">
        {ex.pairs.map((p) => (
          <li key={p.id}><strong><RichText text={p.left} as="span" /></strong> → <RichText text={p.right} as="span" /></li>
        ))}
      </ul>
    </div>
  );
}

// ---------------- Texte à trous ----------------

export function TrousBody({ ex, answer, setAnswer, checked, pager, dock }: BodyProps<TrousEx> & { pager: RefObject<PagerHandle | null>; dock: HTMLElement | null }) {
  const values = answer.kind === 'blanks' ? answer.values : {};
  const order = useMemo(() => [...ex.text.matchAll(/\{\{([a-z0-9]+)\}\}/g)].map((m) => m[1]), [ex.id]);
  const opts = useMemo(() => Object.fromEntries(ex.blanks.map((b) => [b.id, shuffle(b.options)])), [ex.id]);
  const [active, setActive] = useState<string | null>(order[0] ?? null);
  const blank = (id: string) => ex.blanks.find((b) => b.id === id)!;
  const optsRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  const textRef = useRef<HTMLParagraphElement>(null);
  // Les choix sont dans la zone fixe, toujours visibles ; on tourne la page si le trou est plus loin.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!active) return;
    pager.current?.show(textRef.current?.querySelectorAll('.blank')[order.indexOf(active)]);
    (optsRef.current?.querySelector('button') as HTMLElement | null)?.focus({ preventScroll: true });
  }, [active]);
  const choose = (v: string) => {
    if (!active || checked) return;
    const next = { ...values, [active]: v };
    setAnswer({ kind: 'blanks', values: next });
    setActive(order.find((id) => next[id] === undefined) ?? null);
  };
  const parts = ex.text.split(/\{\{([a-z0-9]+)\}\}/g); // texte, id, texte, id…
  return (
    <>
      <RichText class="question" text={ex.question} />
      <p class="hint">Touche un trou, puis choisis le mot en bas de l'écran.</p>
      <p class="trous-text" ref={textRef}>
        {parts.map((part, i) => {
          if (i % 2 === 0) return <RichText key={i} text={part} as="span" />;
          const id = part;
          const n = order.indexOf(id) + 1;
          const v = values[id];
          const ok = checked && v === blank(id).answer;
          return (
            <button
              key={i}
              class={`blank ${active === id && !checked ? 'is-active' : ''} ${v ? 'is-filled' : ''} ${checked ? (ok ? 'is-correct' : 'is-wrong') : ''}`}
              onClick={() => !checked && setActive(id)}
              aria-disabled={checked}
              aria-label={`Trou ${n} : ${v ?? 'vide'}${checked ? (ok ? ', juste' : `, faux, la réponse était ${blank(id).answer}`) : ''}`}
            >
              {checked && <Icon name={ok ? 'check' : 'close'} size={14} />}
              {v ?? `…${n}…`}
            </button>
          );
        })}
      </p>
      {!checked && active && dock && createPortal(
        <div class="blank-options" ref={optsRef}>
          <p class="eyebrow">Trou {order.indexOf(active) + 1} : choisis le mot</p>
          <div class="chips" role="group" aria-label={`Choix pour le trou ${order.indexOf(active) + 1}`}>
            {opts[active].map((o) => (
              <button key={o} class={`chip-btn ${values[active] === o ? 'is-selected' : ''}`} onClick={() => choose(o)}>{o}</button>
            ))}
          </div>
        </div>,
        dock,
      )}
    </>
  );
}

export function TrousDetails({ ex }: { ex: TrousEx }) {
  const full = ex.text.replace(/\{\{([a-z0-9]+)\}\}/g, (_, id) => `**${ex.blanks.find((b) => b.id === id)?.answer ?? '?'}**`);
  return (
    <div class="feedback__block">
      <h3>Le texte complet</h3>
      <RichText text={full} />
    </div>
  );
}

// ---------------- Repère l'erreur ----------------

const KIND_LABEL: Record<ErreurEx['artifactKind'], string> = {
  prompt: 'Prompt', systeme: 'Instruction système', schema: "Schéma d'outil", config: 'Configuration', code: 'Code',
};

export function ErreurBody({ ex, answer, setAnswer, checked }: BodyProps<ErreurEx>) {
  const sel = answer.kind === 'lines' ? answer.selected : [];
  const toggle = (id: string) => !checked && setAnswer({ kind: 'lines', selected: sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id] });
  const nErr = ex.lines.filter((l) => l.error).length;
  return (
    <>
      <RichText class="question" text={ex.question} />
      <p class="hint">Touche la ou les lignes fautives ({nErr > 1 ? `il y en a ${nErr}` : 'il y en a une'}).</p>
      <figure class="artifact">
        <figcaption>{KIND_LABEL[ex.artifactKind]}</figcaption>
        <div class="lines" role="group" aria-label="Lignes">
          {ex.lines.map((l, i) => {
            const s = sel.includes(l.id);
            const state = !checked ? (s ? 'is-selected' : '') : l.error ? (s ? 'is-correct' : 'is-missed') : s ? 'is-wrong' : '';
            return (
              <button key={l.id} class={`line ${state}`} role="checkbox" aria-checked={s} aria-disabled={checked} onClick={() => toggle(l.id)}>
                <span class="line__n" aria-hidden="true">{i + 1}</span>
                <code class="line__text">{l.text || ' '}</code>
                {checked && l.error && <span class="line__tag">{s ? 'trouvée' : 'manquée'}</span>}
                {checked && !l.error && s && <span class="line__tag">correcte</span>}
              </button>
            );
          })}
        </div>
      </figure>
    </>
  );
}

export function ErreurDetails({ ex, answer }: { ex: ErreurEx; answer: Answer }) {
  const sel = answer.kind === 'lines' ? answer.selected : [];
  const shown = ex.lines.filter((l) => l.feedback && (l.error || sel.includes(l.id)));
  return (
    <ul class="opt-feedback">
        {shown.map((l) => (
          <li key={l.id} class={l.error ? 'is-wrong' : 'is-correct'}>
            <span class="opt-feedback__mark">
              <Icon name={l.error ? 'close' : 'check'} size={16} /> Ligne {ex.lines.indexOf(l) + 1} {l.error ? '(erreur)' : '(correcte)'}
            </span>
            <code class="block-code">{l.text}</code>
            <RichText text={l.feedback!} />
          </li>
        ))}
    </ul>
  );
}
