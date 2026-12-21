// Tora, la mascotte. Tigre original en SVG, style « illustration plate » : formes rondes et pleines,
// pas de contour noir, ombres en aplat d'une teinte plus foncée, grands yeux expressifs.
// Couches : queue → cape → oreilles → corps (+ ombre, ventre, rayures, tenue) → pieds → bras
//           → tête (+ rayures, museau, joues) → yeux → nez → bouche → tenue de tête → accessoire.
import type { JSX } from 'preact';
import { useId } from 'preact/hooks';

export type Mood = 'neutre' | 'content' | 'triste' | 'encourage' | 'fete' | 'reflexion';

interface Palette { label: string; fur: string; shade: string; dark: string; light: string; inner: string; nose: string }

export const FURS: Record<string, Palette> = {
  'fur-orange': { label: 'Orange classique', fur: '#FF9524', shade: '#E8740F', dark: '#3A2416', light: '#FFFFFF', inner: '#FFC2B0', nose: '#E8577D' },
  'fur-blanc': { label: 'Tigre blanc', fur: '#F6F3EC', shade: '#DCD5C8', dark: '#34302B', light: '#FFFFFF', inner: '#F8C3CF', nose: '#E8798F' },
  'fur-dore': { label: 'Doré', fur: '#FFC531', shade: '#E8A20F', dark: '#4A2E08', light: '#FFF9E8', inner: '#FFD9A0', nose: '#E8577D' },
  'fur-nuit': { label: 'Bleu nuit', fur: '#4A5C86', shade: '#34446B', dark: '#121828', light: '#E9EDF6', inner: '#9FB0D8', nose: '#F08AA8' },
  'fur-sakura': { label: 'Sakura', fur: '#F8A8C8', shade: '#E486AC', dark: '#4A1630', light: '#FFF6FA', inner: '#FFD8E7', nose: '#D9467A' },
};

export const ACCESSORIES: Record<string, string> = {
  'acc-noeud': 'Nœud papillon',
  'acc-echarpe': 'Écharpe',
  'acc-lunettes-soleil': 'Lunettes de soleil',
  'acc-couronne': 'Couronne',
  'acc-casque-audio': 'Casque audio',
  'acc-fleur': 'Fleur de cerisier',
};

const MOOD_LABEL: Record<Mood, string> = {
  neutre: 'attentif', content: 'content', triste: 'un peu triste', encourage: "qui t'encourage", fete: 'qui fait la fête', reflexion: 'qui réfléchit',
};

interface Props {
  mood?: Mood;
  outfit?: number; // numéro de monde (0 = aucune tenue)
  fur?: string;
  accessory?: string | null;
  size?: number;
  animate?: boolean;
  class?: string;
  /** Purement décoratif (ex. bannières de la carte) : ignoré par les lecteurs d'écran. */
  decorative?: boolean;
}

const R = { strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;

// Géométrie de base
const EYE_L = 78;
const EYE_R = 122;
const EYE_Y = 90;

export function Tiger({ mood = 'neutre', outfit = 0, fur = 'fur-orange', accessory = null, size = 120, animate = true, class: cls = '', decorative = false }: Props) {
  const c = FURS[fur] ?? FURS['fur-orange'];
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bodyClip = `tb-${uid}`;
  const headClip = `th-${uid}`;

  // Bras : [cx, cy, rotation] gauche puis droite.
  const arms: Record<Mood, [number, number, number][]> = {
    neutre: [[40, 172, 18], [160, 172, -18]],
    content: [[40, 170, 24], [160, 170, -24]],
    triste: [[44, 178, 8], [156, 178, -8]],
    encourage: [[40, 172, 18], [166, 124, -150]],
    fete: [[30, 122, 150], [170, 122, -150]],
    reflexion: [[40, 172, 18], [126, 144, -128]],
  };

  return (
    <svg
      class={`tiger ${animate ? `tiger--anim tiger--${mood}` : ''} ${cls}`}
      width={size}
      height={size * 1.15}
      viewBox="0 0 200 230"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : `Tora, le tigre, ${MOOD_LABEL[mood]}`}
    >
      <defs>
        <clipPath id={bodyClip}><ellipse cx={100} cy={164} rx={66} ry={60} /></clipPath>
        <clipPath id={headClip}><ellipse cx={100} cy={92} rx={76} ry={64} /></clipPath>
      </defs>
      <g class="tiger__all">
        {/* Queue */}
        <path d="M148 204 Q192 200 188 158 Q186 140 172 138" stroke={c.fur} stroke-width={16} {...R} />
        <path d="M176 192 l10 4 M186 172 l10 -2" stroke={c.dark} stroke-width={6} {...R} />

        {/* Cape (monde 7) */}
        {outfit === 7 && <path d="M42 142 Q18 222 36 228 L164 228 Q182 222 158 142 Z" fill="#C62828" />}

        {/* Oreilles */}
        <g>
          <circle cx={42} cy={44} r={26} fill={c.fur} />
          <circle cx={45} cy={47} r={14} fill={c.inner} />
          <circle cx={158} cy={44} r={26} fill={c.fur} />
          <circle cx={155} cy={47} r={14} fill={c.inner} />
        </g>

        {/* Corps */}
        <ellipse cx={100} cy={164} rx={66} ry={60} fill={c.fur} />
        <g clip-path={`url(#${bodyClip})`}>
          <ellipse cx={100} cy={236} rx={90} ry={40} fill={c.shade} />
          {outfit !== 1 && outfit !== 6 && outfit !== 10 && (
            <>
              <ellipse cx={100} cy={182} rx={40} ry={38} fill={c.light} />
              <path d="M32 150 Q48 152 54 160 Q44 162 32 160 Z M168 150 Q152 152 146 160 Q156 162 168 160 Z" fill={c.dark} />
              <path d="M36 176 Q50 178 54 186 Q44 188 36 186 Z M164 176 Q150 178 146 186 Q156 188 164 186 Z" fill={c.dark} />
            </>
          )}
          <BodyOutfit outfit={outfit} c={c} />
        </g>
        {/* Pieds */}
        <ellipse cx={74} cy={222} rx={20} ry={10} fill={c.shade} />
        <ellipse cx={126} cy={222} rx={20} ry={10} fill={c.shade} />

        {/* Bras */}
        {arms[mood].map(([cx, cy, r], i) => (
          <g key={i} transform={`rotate(${r} ${cx} ${cy})`}>
            <ellipse cx={cx} cy={cy} rx={14} ry={24} fill={c.shade} />
            <ellipse cx={cx} cy={cy + 14} rx={9} ry={7} fill={c.light} opacity={0.9} />
          </g>
        ))}
        {outfit === 7 && (
          <g>
            <path d="M24 178 h30 v16 q0 16 -15 22 q-15 -6 -15 -22z" fill="#475569" />
            <path d="M39 184 v24 M30 196 h18" stroke="#FBBF24" stroke-width={4} {...R} />
          </g>
        )}

        {/* Tête */}
        <ellipse cx={100} cy={92} rx={76} ry={64} fill={c.fur} />
        <g clip-path={`url(#${headClip})`}>
          {/* ombre sous la tête */}
          <ellipse cx={100} cy={168} rx={90} ry={32} fill={c.shade} />
          {/* rayures du front */}
          <path d="M100 26 C93 38 93 52 100 62 C107 52 107 38 100 26 Z" fill={c.dark} />
          <path d="M74 32 C72 42 74 52 80 58 C82 48 80 38 74 32 Z" fill={c.dark} />
          <path d="M126 32 C128 42 126 52 120 58 C118 48 120 38 126 32 Z" fill={c.dark} />
          {/* rayures des joues */}
          <path d="M22 84 Q40 84 50 94 Q36 98 22 96 Z M22 106 Q38 106 46 114 Q34 118 22 116 Z" fill={c.dark} />
          <path d="M178 84 Q160 84 150 94 Q164 98 178 96 Z M178 106 Q162 106 154 114 Q166 118 178 116 Z" fill={c.dark} />
        </g>

        {/* Museau */}
        <g fill={c.light}>
          <ellipse cx={84} cy={124} rx={25} ry={19} />
          <ellipse cx={116} cy={124} rx={25} ry={19} />
          <ellipse cx={100} cy={134} rx={18} ry={14} />
        </g>
        <g fill={c.dark} opacity={0.55}>
          <circle cx={76} cy={124} r={2.2} /><circle cx={82} cy={131} r={2.2} /><circle cx={70} cy={131} r={2.2} />
          <circle cx={124} cy={124} r={2.2} /><circle cx={118} cy={131} r={2.2} /><circle cx={130} cy={131} r={2.2} />
        </g>
        {(mood === 'content' || mood === 'fete' || mood === 'encourage') && (
          <g fill="#FF6F91" opacity={0.45}>
            <ellipse cx={48} cy={116} rx={11} ry={7} />
            <ellipse cx={152} cy={116} rx={11} ry={7} />
          </g>
        )}

        <Eyes mood={mood} c={c} />

        {/* Nez */}
        <path d="M89 109 Q100 102 111 109 Q109 117 100 121 Q91 117 89 109 Z" fill={c.nose} />
        <ellipse cx={96} cy={109} rx={3.5} ry={2} fill="#FFFFFF" opacity={0.6} />
        <Mouth mood={mood} c={c} />

        <HeadOutfit outfit={outfit} c={c} />
        {accessory && <Accessory id={accessory} c={c} />}
      </g>
    </svg>
  );
}

function Eyes({ mood, c }: { mood: Mood; c: Palette }) {
  // Yeux de joie fermés (fête) : deux arcs épais.
  if (mood === 'fete') {
    return (
      <g stroke={c.dark} stroke-width={8} {...R}>
        <path d={`M${EYE_L - 16} ${EYE_Y + 6} Q${EYE_L} ${EYE_Y - 16} ${EYE_L + 16} ${EYE_Y + 6}`} />
        <path d={`M${EYE_R - 16} ${EYE_Y + 6} Q${EYE_R} ${EYE_Y - 16} ${EYE_R + 16} ${EYE_Y + 6}`} />
      </g>
    );
  }
  // Direction du regard selon l'humeur.
  const look: Record<Mood, [number, number]> = {
    neutre: [3, 3], content: [2, 2], triste: [0, 7], encourage: [2, 1], fete: [0, 0], reflexion: [7, -7],
  };
  const [dx, dy] = look[mood];
  const eye = (cx: number, inward: number) => (
    <g>
      <ellipse cx={cx} cy={EYE_Y} rx={25} ry={27} fill={c.shade} opacity={0.55} />
      <ellipse cx={cx} cy={EYE_Y} rx={21} ry={23} fill="#FFFFFF" />
      <circle cx={cx + dx * inward} cy={EYE_Y + dy} r={12} fill={c.dark} />
      <circle cx={cx + dx * inward + 4} cy={EYE_Y + dy - 5} r={4.5} fill="#FFFFFF" />
      <circle cx={cx + dx * inward - 4} cy={EYE_Y + dy + 5} r={2} fill="#FFFFFF" />
    </g>
  );
  // Regard tourné vers le centre (mignon) sauf en réflexion (regard en l'air, même direction).
  const inL = mood === 'reflexion' ? 1 : 1;
  const inR = mood === 'reflexion' ? 1 : -1;

  let lids: JSX.Element | null = null;
  if (mood === 'content') {
    // Paupières inférieures relevées : yeux qui sourient.
    lids = (
      <g fill={c.fur}>
        <ellipse cx={EYE_L} cy={EYE_Y + 26} rx={25} ry={12} />
        <ellipse cx={EYE_R} cy={EYE_Y + 26} rx={25} ry={12} />
      </g>
    );
  } else if (mood === 'triste') {
    // Paupières supérieures tombantes vers l'extérieur.
    lids = (
      <g>
        <path d={`M${EYE_L - 26} ${EYE_Y - 30} H${EYE_L + 24} V${EYE_Y - 14} L${EYE_L - 24} ${EYE_Y - 2} Z`} fill={c.fur} />
        <path d={`M${EYE_R + 26} ${EYE_Y - 30} H${EYE_R - 24} V${EYE_Y - 14} L${EYE_R + 24} ${EYE_Y - 2} Z`} fill={c.fur} />
        <path d={`M${EYE_L - 22} ${EYE_Y - 3} L${EYE_L + 20} ${EYE_Y - 14} M${EYE_R + 22} ${EYE_Y - 3} L${EYE_R - 20} ${EYE_Y - 14}`} stroke={c.dark} stroke-width={5} {...R} />
        <path d="M56 112 q-6 10 0 14 q6 -4 0 -14z" fill="#5AB0F0" />
      </g>
    );
  } else if (mood === 'encourage') {
    // Sourcils relevés, énergiques.
    lids = (
      <g stroke={c.dark} stroke-width={7} {...R}>
        <path d={`M${EYE_L - 16} ${EYE_Y - 32} Q${EYE_L} ${EYE_Y - 42} ${EYE_L + 16} ${EYE_Y - 34}`} />
        <path d={`M${EYE_R - 16} ${EYE_Y - 34} Q${EYE_R} ${EYE_Y - 42} ${EYE_R + 16} ${EYE_Y - 32}`} />
      </g>
    );
  } else if (mood === 'reflexion') {
    // Un sourcil levé, l'autre plat.
    lids = (
      <g stroke={c.dark} stroke-width={6} {...R}>
        <path d={`M${EYE_L - 15} ${EYE_Y - 30} L${EYE_L + 14} ${EYE_Y - 30}`} />
        <path d={`M${EYE_R - 14} ${EYE_Y - 34} Q${EYE_R} ${EYE_Y - 44} ${EYE_R + 16} ${EYE_Y - 36}`} />
      </g>
    );
  }
  return (
    <g>
      {eye(EYE_L, inL)}
      {eye(EYE_R, inR)}
      {lids}
    </g>
  );
}

function Mouth({ mood, c }: { mood: Mood; c: Palette }) {
  const line = { stroke: c.dark, 'stroke-width': 4.5, ...R };
  switch (mood) {
    case 'fete':
    case 'encourage': {
      const big = mood === 'fete';
      return (
        <g>
          <path d={big ? 'M80 124 Q100 162 120 124 Q100 132 80 124 Z' : 'M86 125 Q100 152 114 125 Q100 131 86 125 Z'} fill="#7A1F2B" />
          <path d={big ? 'M89 145 Q100 156 111 145 Q100 138 89 145 Z' : 'M92 140 Q100 148 108 140 Q100 135 92 140 Z'} fill="#FF7E97" />
        </g>
      );
    }
    case 'content':
      return <g {...line}><path d="M100 121 V126" /><path d="M100 126 Q92 136 83 129" /><path d="M100 126 Q108 136 117 129" /></g>;
    case 'triste':
      return <g {...line}><path d="M100 121 V126" /><path d="M88 138 Q100 128 112 138" /></g>;
    case 'reflexion':
      return <g {...line}><path d="M100 121 V126" /><path d="M95 133 Q104 129 113 133" /></g>;
    default:
      return <g {...line}><path d="M100 121 V126" /><path d="M100 126 Q94 132 88 128" /><path d="M100 126 Q106 132 112 128" /></g>;
  }
}

function BodyOutfit({ outfit, c }: { outfit: number; c: Palette }) {
  switch (outfit) {
    case 1: // kimono d'élève
      return (
        <g>
          <rect x={20} y={130} width={160} height={110} fill="#FBFAF6" />
          <path d="M60 140 L100 182 L140 140" stroke="#D9D3C7" stroke-width={10} {...R} />
          <rect x={20} y={188} width={160} height={12} fill={c.dark} />
          <path d="M94 198 l-6 18 M106 198 l6 18" stroke={c.dark} stroke-width={6} {...R} />
        </g>
      );
    case 3: // armure légère
      return (
        <g fill="#B23A3A">
          <rect x={58} y={170} width={84} height={10} rx={5} />
          <rect x={62} y={186} width={76} height={10} rx={5} />
          <rect x={68} y={202} width={64} height={10} rx={5} />
        </g>
      );
    case 5: // ceinture à outils
      return (
        <g>
          <rect x={20} y={188} width={160} height={14} fill="#8B5A2B" />
          <rect x={92} y={186} width={16} height={18} rx={3} fill="#F2C14E" />
          <rect x={62} y={200} width={8} height={16} rx={2} fill="#9CA3AF" />
          <rect x={130} y={200} width={7} height={18} rx={2} fill="#F59E0B" />
        </g>
      );
    case 6: // blouse de laborantin
      return (
        <g>
          <rect x={20} y={128} width={160} height={110} fill="#FFFFFF" />
          <path d="M66 136 L100 186 L134 136" stroke="#C9CFD8" stroke-width={8} {...R} />
          <rect x={120} y={188} width={22} height={16} rx={3} fill="#E5E9EF" />
          <rect x={126} y={182} width={4} height={14} rx={2} fill="#2563EB" />
        </g>
      );
    case 10: // toge de maître
      return (
        <g>
          <rect x={20} y={128} width={160} height={110} fill="#6D28D9" />
          <path d="M66 136 L100 186 L134 136" stroke="#FBBF24" stroke-width={8} {...R} />
        </g>
      );
    default:
      return null;
  }
}

function HeadOutfit({ outfit, c }: { outfit: number; c: Palette }) {
  switch (outfit) {
    case 2: // bandeau de calligraphe
      return (
        <g {...R} stroke="#E0303F">
          <path d="M28 60 Q100 30 172 60" stroke-width={13} />
          <path d="M168 60 l20 -10 M168 60 l18 12" stroke-width={8} />
        </g>
      );
    case 3: // casque léger de samouraï (bandeau rouge)
      return <path d="M30 58 Q100 28 170 58" stroke="#B23A3A" stroke-width={12} {...R} />;
    case 4: // lunettes de bibliothécaire
      return (
        <g stroke="#7A4A1E" stroke-width={5} {...R}>
          <circle cx={EYE_L} cy={EYE_Y} r={26} />
          <circle cx={EYE_R} cy={EYE_Y} r={26} />
          <path d={`M${EYE_L + 24} ${EYE_Y - 4} Q100 ${EYE_Y - 12} ${EYE_R - 24} ${EYE_Y - 4}`} />
        </g>
      );
    case 8: // bandeau de codeur
      return (
        <g>
          <path d="M28 60 Q100 30 172 60" stroke="#1F2937" stroke-width={15} {...R} />
          <text x={100} y={51} text-anchor="middle" font-size={14} font-weight={800} fill="#22D3EE" font-family="ui-monospace, monospace">{'</>'}</text>
        </g>
      );
    case 9: // casque de chantier
      return (
        <g>
          <path d="M30 58 Q34 0 100 -2 Q166 0 170 58 Z" fill="#FFCC1F" />
          <path d="M100 0 V56" stroke="#E5A800" stroke-width={8} {...R} />
          <rect x={18} y={52} width={164} height={14} rx={7} fill="#F5B800" />
        </g>
      );
    case 10: // toque de diplômé
      return (
        <g>
          <path d="M52 22 L100 2 L148 22 L100 42Z" fill="#1F1F1F" />
          <rect x={78} y={28} width={44} height={14} rx={2} fill="#1F1F1F" />
          <path d="M148 22 v24" stroke="#FBBF24" stroke-width={4} {...R} />
          <circle cx={148} cy={48} r={4} fill="#FBBF24" />
        </g>
      );
    default:
      void c;
      return null;
  }
}

function Accessory({ id, c }: { id: string; c: Palette }) {
  switch (id) {
    case 'acc-noeud':
      return (
        <g>
          <path d="M100 156 L76 144 L76 168 Z M100 156 L124 144 L124 168 Z" fill="#E11D48" />
          <circle cx={100} cy={156} r={7} fill="#BE123C" />
        </g>
      );
    case 'acc-echarpe':
      return (
        <g fill="#14B8A6">
          <path d="M44 146 Q100 170 156 146 L156 162 Q100 186 44 162 Z" />
          <path d="M124 168 L134 206 L118 206 L112 172 Z" fill="#0E9F8E" />
        </g>
      );
    case 'acc-lunettes-soleil':
      return (
        <g fill="#111827">
          <path d={`M${EYE_L - 26} ${EYE_Y - 14} H${EYE_L + 22} L${EYE_L + 18} ${EYE_Y + 12} Q${EYE_L} ${EYE_Y + 22} ${EYE_L - 22} ${EYE_Y + 10} Z`} />
          <path d={`M${EYE_R - 22} ${EYE_Y - 14} H${EYE_R + 26} L${EYE_R + 22} ${EYE_Y + 10} Q${EYE_R} ${EYE_Y + 22} ${EYE_R - 18} ${EYE_Y + 12} Z`} />
          <rect x={96} y={EYE_Y - 12} width={8} height={5} rx={2} />
          <path d={`M${EYE_L - 18} ${EYE_Y - 8} l10 0`} stroke="#FFFFFF" stroke-width={3} opacity={0.6} {...R} />
        </g>
      );
    case 'acc-couronne':
      return <path d="M64 32 L70 2 L86 20 L100 -6 L114 20 L130 2 L136 32 Z" fill="#FFC531" />;
    case 'acc-casque-audio':
      return (
        <g>
          <path d="M26 92 Q26 16 100 16 Q174 16 174 92" stroke="#374151" stroke-width={10} fill="none" />
          <rect x={10} y={80} width={24} height={36} rx={10} fill="#2563EB" />
          <rect x={166} y={80} width={24} height={36} rx={10} fill="#2563EB" />
        </g>
      );
    case 'acc-fleur':
      return (
        <g transform="translate(160 30)">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx={0} cy={-10} rx={7} ry={10} fill="#FBCFE8" transform={`rotate(${a})`} />
          ))}
          <circle r={5} fill="#F59E0B" />
        </g>
      );
    default:
      void c;
      return null;
  }
}
