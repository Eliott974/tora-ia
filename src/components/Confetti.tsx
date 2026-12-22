// Confettis de fin de partie. Purement décoratifs ; absents si les animations sont réduites.
import { useMemo } from 'preact/hooks';
import { prefersReducedMotion } from '../lib/platform';

const COLORS = ['#ff7a00', '#2fb768', '#2563eb', '#f6c453', '#d946ef'];

export function Confetti() {
  const pieces = useMemo(
    () => (prefersReducedMotion() ? [] : Array.from({ length: 28 }, (_, i) => ({
      left: `${Math.random() * 100}%`,
      background: COLORS[i % COLORS.length],
      animationDelay: `${Math.random() * 500}ms`,
      animationDuration: `${1500 + Math.random() * 1100}ms`,
    }))),
    [],
  );
  if (!pieces.length) return null;
  return <div class="confetti" aria-hidden="true">{pieces.map((s, i) => <i key={i} style={s} />)}</div>;
}
