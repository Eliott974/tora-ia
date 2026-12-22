// Types d'exercices « interactifs » : remettre dans l'ordre, relier, texte à trous, repère l'erreur.
// Tout se fait au toucher (pas de glisser-déposer), avec des repères textuels en plus des couleurs.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Answer } from '../../lib/grade';
import type { ErreurEx, OrdreEx, RelierEx, TrousEx } from '../../lib/types';
import { shuffle, shuffleNotIdentity, type Rng } from '../../lib/random';
import { prefersReducedMotion } from '../../lib/platform';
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

const reveal = (el: Element | null | undefined) =>
  el?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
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
    setTimeout(() => (poolRef.current?.querySelector('button') as HTMLElement | null)?.focus(), 0);
  };
  const remove = (id: string) => !checked && setAnswer({ kind: 'order', ids: seq.filter((x) => x !== id) });
  return (
    <>
      <RichText class="question" text={ex.question} />
      <p class="hint">Touche les éléments dans le bon ordre. Touche un élément placé pour le retirer.</p>
      <ol class="order-seq" aria-label="Ta séquence">
        {ex.items.map((_, i) => {
          const id = seq[i];
          // Une seule case vide à la fois : les éléments à placer restent visibles à l'écran.
          if (!checked && i > seq.length) return null;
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

export function RelierBody({ ex, answer, setAnswer, checked }: BodyProps<RelierEx>) {
  const pairs = answer.kind === 'match' ? answer.pairs : {};
  const lefts = useMemo(() => shuffle(ex.pairs), [ex.id]);
  const rights = useMemo(() => derangeAgainst(ex.pairs, lefts), [ex.id]);
  const [active, setActive] = useState<string | null>(null);
  const rightCol = useRef<HTMLDivElement>(null);
  // En une colonne (petit écran, grand texte), on fait apparaître les définitions après le choix d'un terme.
  useEffect(() => {
    if (active && rightCol.current && getComputedStyle(rightCol.current.parentElement!).gridTemplateColumns.split(' ').length === 1) reveal(rightCol.current);
  }, [active]);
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
        <div class="match__col" role="group" aria-label="Définitions" ref={rightCol}>
          {rights.map((p) => {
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
          })}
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

export function TrousBody({ ex, answer, setAnswer, checked }: BodyProps<TrousEx>) {
  const values = answer.kind === 'blanks' ? answer.values : {};
  const order = useMemo(() => [...ex.text.matchAll(/\{\{([a-z0-9]+)\}\}/g)].map((m) => m[1]), [ex.id]);
  const opts = useMemo(() => Object.fromEntries(ex.blanks.map((b) => [b.id, shuffle(b.options)])), [ex.id]);
  const [active, setActive] = useState<string | null>(order[0] ?? null);
  const blank = (id: string) => ex.blanks.find((b) => b.id === id)!;
  const optsRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  // Les choix doivent rester visibles au-dessus du bouton fixe « Vérifier ».
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!active) return;
    reveal(optsRef.current);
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
      <p class="hint">Touche un trou, puis choisis le mot qui convient en dessous du texte.</p>
      <p class="trous-text">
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
      {!checked && active && (
        <div class="blank-options" ref={optsRef}>
          <p class="eyebrow">Trou {order.indexOf(active) + 1} : choisis le mot</p>
          <div class="chips" role="group" aria-label={`Choix pour le trou ${order.indexOf(active) + 1}`}>
            {opts[active].map((o) => (
              <button key={o} class={`chip-btn ${values[active] === o ? 'is-selected' : ''}`} onClick={() => choose(o)}>{o}</button>
            ))}
          </div>
        </div>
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
    <div class="feedback__block">
      <h3>{shown.filter((l) => l.error).length > 1 ? 'Les lignes fautives' : 'La ligne fautive'}</h3>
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
    </div>
  );
}
