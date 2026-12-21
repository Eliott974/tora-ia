// Tora, la mascotte. SVG original dessiné à la main, composé en couches :
// queue → cape éventuelle → corps (ou tenue) → bras → oreilles → tête → rayures → museau → yeux → bouche → tenue de tête → accessoire.
import type { JSX } from 'preact';

export type Mood = 'neutre' | 'content' | 'triste' | 'encourage' | 'fete' | 'reflexion';

export const FURS: Record<string, { label: string; fur: string; dark: string; light: string; inner: string }> = {
  'fur-orange': { label: 'Orange classique', fur: '#FF8A1F', dark: '#1A1A1A', light: '#FFFFFF', inner: '#FFC9A3' },
  'fur-blanc': { label: 'Tigre blanc', fur: '#F4F1EA', dark: '#2B2B2B', light: '#FFFFFF', inner: '#F6C6CF' },
  'fur-dore': { label: 'Doré', fur: '#F5B82E', dark: '#3A2508', light: '#FFF8E6', inner: '#FFD9A0' },
  'fur-nuit': { label: 'Bleu nuit', fur: '#3B4A6B', dark: '#0B0F1A', light: '#E6E9F0', inner: '#8EA0C8' },
  'fur-sakura': { label: 'Sakura', fur: '#F7A1C4', dark: '#4A1630', light: '#FFF5F9', inner: '#FFD3E4' },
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
  neutre: 'attentif', content: 'content', triste: 'un peu triste', encourage: 'qui t\'encourage', fete: 'qui fait la fête', reflexion: 'qui réfléchit',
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

const L = { strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;

export function Tiger({ mood = 'neutre', outfit = 0, fur = 'fur-orange', accessory = null, size = 120, animate = true, class: cls = '', decorative = false }: Props) {
  const c = FURS[fur] ?? FURS['fur-orange'];
  const bodyFill = outfit === 1 ? '#FAFAF7' : outfit === 6 ? '#FFFFFF' : outfit === 10 ? '#6D28D9' : c.fur;
  const happyEyes = mood === 'content' || mood === 'fete';
  const blush = mood === 'content' || mood === 'fete' || mood === 'encourage';

  // Bras : [cx, cy, rotation] pour gauche et droite selon l'humeur.
  const arms: Record<Mood, [number, number, number][]> = {
    neutre: [[60, 204, 15], [140, 204, -15]],
    content: [[60, 204, 15], [140, 204, -15]],
    triste: [[64, 208, 5], [136, 208, -5]],
    encourage: [[60, 204, 15], [158, 166, -150]],
    fete: [[40, 158, 150], [160, 158, -150]],
    reflexion: [[60, 204, 15], [124, 160, -140]],
  };

  const eye = (cx: number, dx: number, dy: number) => (
    <g>
      <ellipse cx={cx} cy={92} rx={12} ry={14} fill="#FFFFFF" stroke={c.dark} stroke-width={3} />
      <circle cx={cx + dx} cy={94 + dy} r={7} fill={c.dark} />
      <circle cx={cx + dx + 3} cy={90 + dy} r={2.5} fill="#FFFFFF" />
    </g>
  );

  let eyes: JSX.Element;
  if (happyEyes) {
    eyes = (
      <g stroke={c.dark} stroke-width={5} {...L}>
        <path d="M60 97 Q72 82 84 97" />
        <path d="M116 97 Q128 82 140 97" />
      </g>
    );
  } else if (mood === 'reflexion') {
    eyes = <g>{eye(72, 4, -5)}{eye(128, 4, -5)}</g>;
  } else if (mood === 'triste') {
    eyes = (
      <g>
        {eye(72, 0, 4)}{eye(128, 0, 4)}
        <g stroke={c.dark} stroke-width={4} {...L}>
          <path d="M60 76 L82 69" />
          <path d="M118 69 L140 76" />
        </g>
        <path d="M58 110 q-4 7 0 10 q4 -3 0 -10z" fill="#4FA3E0" />
      </g>
    );
  } else if (mood === 'encourage') {
    eyes = (
      <g>
        {eye(72, 0, 0)}{eye(128, 0, 0)}
        <g stroke={c.dark} stroke-width={4} {...L}>
          <path d="M60 72 Q72 64 84 72" />
          <path d="M116 72 Q128 64 140 72" />
        </g>
      </g>
    );
  } else {
    eyes = <g>{eye(72, 0, 0)}{eye(128, 0, 0)}</g>;
  }

  let mouth: JSX.Element;
  const nose = <path d="M100 124 V130" stroke={c.dark} stroke-width={3.5} {...L} />;
  switch (mood) {
    case 'content':
      mouth = <g stroke={c.dark} stroke-width={3.5} {...L}>{nose}<path d="M100 130 Q92 140 84 133" /><path d="M100 130 Q108 140 116 133" /></g>;
      break;
    case 'triste':
      mouth = <g stroke={c.dark} stroke-width={3.5} {...L}>{nose}<path d="M88 141 Q100 131 112 141" /></g>;
      break;
    case 'encourage':
      mouth = (
        <g>
          <path d="M86 131 Q100 150 114 131 Z" fill="#8A1C12" stroke={c.dark} stroke-width={3} stroke-linejoin="round" />
          <path d="M93 141 Q100 147 107 141 Q100 137 93 141Z" fill="#FF6B81" />
        </g>
      );
      break;
    case 'fete':
      mouth = (
        <g>
          <path d="M82 130 Q100 160 118 130 Z" fill="#8A1C12" stroke={c.dark} stroke-width={3} stroke-linejoin="round" />
          <path d="M90 144 Q100 154 110 144 Q100 139 90 144Z" fill="#FF6B81" />
        </g>
      );
      break;
    case 'reflexion':
      mouth = <g stroke={c.dark} stroke-width={3.5} {...L}>{nose}<path d="M96 136 Q104 132 112 135" /></g>;
      break;
    default:
      mouth = <g stroke={c.dark} stroke-width={3.5} {...L}>{nose}<path d="M100 130 Q94 136 88 132" /><path d="M100 130 Q106 136 112 132" /></g>;
  }

  const anim = animate ? `tiger--anim tiger--${mood}` : '';
  return (
    <svg
      class={`tiger ${anim} ${cls}`}
      width={size}
      height={size * 1.15}
      viewBox="0 0 200 230"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : `Tora, le tigre, ${MOOD_LABEL[mood]}`}
    >
      <g class="tiger__all">
        {/* Queue */}
        <path d="M140 214 Q182 210 184 176 Q186 160 174 156" stroke={c.dark} stroke-width={16} {...L} />
        <path d="M140 214 Q182 210 184 176 Q186 160 174 156" stroke={c.fur} stroke-width={10} {...L} />
        <path d="M172 200 l6 6 M180 186 l8 2" stroke={c.dark} stroke-width={4} {...L} />

        {/* Cape (monde 7), derrière le corps */}
        {outfit === 7 && <path d="M52 176 Q28 228 40 230 L160 230 Q172 228 148 176 Z" fill="#B91C1C" stroke={c.dark} stroke-width={3} />}

        {/* Corps */}
        <ellipse cx={100} cy={196} rx={50} ry={32} fill={bodyFill} stroke={c.dark} stroke-width={4} />
        {outfit !== 1 && outfit !== 6 && outfit !== 10 && (
          <g>
            <ellipse cx={100} cy={203} rx={28} ry={20} fill={c.light} />
            <path d="M56 186 q10 4 12 12 M144 186 q-10 4 -12 12" stroke={c.dark} stroke-width={5} {...L} />
          </g>
        )}
        <BodyOutfit outfit={outfit} dark={c.dark} />

        {/* Bras */}
        {arms[mood].map(([cx, cy, r], i) => (
          <g key={i} transform={`rotate(${r} ${cx} ${cy})`}>
            <ellipse cx={cx} cy={cy} rx={12} ry={20} fill={c.fur} stroke={c.dark} stroke-width={4} />
            <ellipse cx={cx} cy={cy + 12} rx={7} ry={5} fill={c.light} />
          </g>
        ))}
        {outfit === 7 && (
          <g>
            <path d="M40 196 h24 v14 q0 12 -12 18 q-12 -6 -12 -18z" fill="#475569" stroke={c.dark} stroke-width={3} />
            <path d="M52 202 v18 M45 210 h14" stroke="#FBBF24" stroke-width={3} {...L} />
          </g>
        )}

        {/* Oreilles */}
        <circle cx={50} cy={48} r={24} fill={c.fur} stroke={c.dark} stroke-width={4} />
        <circle cx={50} cy={50} r={12} fill={c.inner} />
        <circle cx={150} cy={48} r={24} fill={c.fur} stroke={c.dark} stroke-width={4} />
        <circle cx={150} cy={50} r={12} fill={c.inner} />

        {/* Tête */}
        <ellipse cx={100} cy={100} rx={76} ry={66} fill={c.fur} stroke={c.dark} stroke-width={4} />
        <path d="M100 36 L91 60 Q100 66 109 60 Z" fill={c.dark} />
        <g stroke={c.dark} stroke-width={6} {...L}>
          <path d="M74 42 Q80 54 72 64" />
          <path d="M126 42 Q120 54 128 64" />
          <path d="M26 88 Q42 92 48 102" />
          <path d="M28 110 Q40 112 46 120" />
          <path d="M174 88 Q158 92 152 102" />
          <path d="M172 110 Q160 112 154 120" />
        </g>

        {/* Museau */}
        <ellipse cx={80} cy={128} rx={28} ry={22} fill={c.light} />
        <ellipse cx={120} cy={128} rx={28} ry={22} fill={c.light} />
        <ellipse cx={100} cy={142} rx={20} ry={14} fill={c.light} />
        <g fill={c.dark}>
          <circle cx={74} cy={128} r={2} /><circle cx={80} cy={135} r={2} /><circle cx={68} cy={135} r={2} />
          <circle cx={126} cy={128} r={2} /><circle cx={120} cy={135} r={2} /><circle cx={132} cy={135} r={2} />
        </g>
        {blush && (
          <g fill="#FF7A8A" opacity={0.45}>
            <ellipse cx={50} cy={116} rx={10} ry={6} />
            <ellipse cx={150} cy={116} rx={10} ry={6} />
          </g>
        )}
        <path d="M89 113 Q100 106 111 113 Q106 123 100 124 Q94 123 89 113 Z" fill={c.dark} />

        {eyes}
        {mouth}

        <HeadOutfit outfit={outfit} dark={c.dark} />
        {accessory && <Accessory id={accessory} dark={c.dark} />}
      </g>
    </svg>
  );
}

function BodyOutfit({ outfit, dark }: { outfit: number; dark: string }) {
  switch (outfit) {
    case 1: // kimono d'élève
      return (
        <g>
          <path d="M82 167 L100 198 L118 167" stroke={dark} stroke-width={4} {...L} />
          <rect x={56} y={204} width={88} height={8} rx={3} fill={dark} />
          <path d="M96 212 l-4 12 M104 212 l4 12" stroke={dark} stroke-width={4} {...L} />
        </g>
      );
    case 3: // armure légère
      return (
        <g stroke={dark} stroke-width={3} stroke-linejoin="round">
          <path d="M50 178 Q60 166 80 170 L76 190 Q60 192 50 186Z" fill="#8B1E1E" />
          <path d="M150 178 Q140 166 120 170 L124 190 Q140 192 150 186Z" fill="#8B1E1E" />
          <path d="M80 198 H120 M82 208 H118 M86 218 H114" stroke="#8B1E1E" stroke-width={4} />
        </g>
      );
    case 5: // ceinture à outils
      return (
        <g>
          <rect x={54} y={204} width={92} height={10} rx={3} fill="#8B5A2B" stroke={dark} stroke-width={2} />
          <rect x={70} y={212} width={6} height={13} rx={1} fill="#9CA3AF" stroke={dark} stroke-width={1.5} />
          <rect x={120} y={212} width={5} height={14} rx={1} fill="#F59E0B" stroke={dark} stroke-width={1.5} />
          <rect x={96} y={203} width={8} height={12} rx={1} fill="#D1D5DB" stroke={dark} stroke-width={1.5} />
        </g>
      );
    case 6: // blouse de laborantin
      return (
        <g stroke="#9CA3AF" stroke-width={3} {...L}>
          <path d="M84 166 L100 200 L116 166" />
          <rect x={112} y={200} width={16} height={11} rx={2} />
          <path d="M116 198 v8" stroke="#2563EB" />
        </g>
      );
    case 10: // toge de maître
      return <path d="M84 166 L100 200 L116 166" stroke="#FBBF24" stroke-width={4} {...L} />;
    default:
      return null;
  }
}

function HeadOutfit({ outfit, dark }: { outfit: number; dark: string }) {
  switch (outfit) {
    case 2: // bandeau de calligraphe
      return (
        <g stroke="#D7263D" {...L}>
          <path d="M28 72 Q100 44 172 72" stroke-width={10} />
          <path d="M170 72 l16 -8 M170 72 l16 8" stroke-width={6} />
        </g>
      );
    case 4: // lunettes de bibliothécaire
      return (
        <g stroke="#5B3A1A" stroke-width={4} {...L}>
          <circle cx={72} cy={92} r={18} />
          <circle cx={128} cy={92} r={18} />
          <path d="M90 90 Q100 84 110 90 M54 88 L30 82 M146 88 L170 82" />
        </g>
      );
    case 8: // bandeau de codeur
      return (
        <g>
          <path d="M28 72 Q100 44 172 72" stroke="#111827" stroke-width={12} {...L} />
          <text x={100} y={64} text-anchor="middle" font-size={13} font-weight={800} fill="#22D3EE" font-family="ui-monospace, monospace">{'</>'}</text>
        </g>
      );
    case 9: // casque de chantier
      return (
        <g stroke={dark} stroke-width={4} stroke-linejoin="round">
          <path d="M36 64 Q40 16 100 14 Q160 16 164 64 Z" fill="#FACC15" />
          <rect x={26} y={60} width={148} height={10} rx={5} fill="#FACC15" />
          <path d="M100 16 V60" stroke="#CA8A04" />
        </g>
      );
    case 10: // toque de diplômé
      return (
        <g>
          <path d="M56 32 L100 14 L144 32 L100 50Z" fill="#1F1F1F" />
          <rect x={80} y={36} width={40} height={12} fill="#1F1F1F" />
          <path d="M144 32 v20" stroke="#FBBF24" stroke-width={3} {...L} />
          <circle cx={144} cy={54} r={3} fill="#FBBF24" />
        </g>
      );
    default:
      return null;
  }
}

function Accessory({ id, dark }: { id: string; dark: string }) {
  switch (id) {
    case 'acc-noeud':
      return (
        <g stroke={dark} stroke-width={3} stroke-linejoin="round">
          <path d="M100 168 L80 158 L80 178 Z M100 168 L120 158 L120 178 Z" fill="#E11D48" />
          <circle cx={100} cy={168} r={5} fill="#BE123C" />
        </g>
      );
    case 'acc-echarpe':
      return (
        <g stroke={dark} stroke-width={3} stroke-linejoin="round">
          <path d="M54 160 Q100 182 146 160 L146 172 Q100 194 54 172 Z" fill="#0E9F8E" />
          <path d="M124 176 L132 210 L118 210 L114 180 Z" fill="#0E9F8E" />
        </g>
      );
    case 'acc-lunettes-soleil':
      return (
        <g stroke={dark} stroke-width={3} stroke-linejoin="round">
          <path d="M54 82 H90 L86 102 Q72 108 58 100 Z" fill="#111827" />
          <path d="M110 82 H146 L142 100 Q128 108 114 102 Z" fill="#111827" />
          <path d="M90 86 H110" stroke-width={4} />
        </g>
      );
    case 'acc-couronne':
      return <path d="M66 40 L72 12 L88 30 L100 6 L112 30 L128 12 L134 40 Z" fill="#FBBF24" stroke={dark} stroke-width={3} stroke-linejoin="round" />;
    case 'acc-casque-audio':
      return (
        <g stroke={dark} stroke-width={3}>
          <path d="M30 96 Q30 24 100 24 Q170 24 170 96" stroke="#374151" stroke-width={8} fill="none" />
          <rect x={18} y={86} width={20} height={32} rx={8} fill="#2563EB" />
          <rect x={162} y={86} width={20} height={32} rx={8} fill="#2563EB" />
        </g>
      );
    case 'acc-fleur':
      return (
        <g transform="translate(150 42)">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx={0} cy={-9} rx={6} ry={9} fill="#FBCFE8" stroke={dark} stroke-width={2} transform={`rotate(${a})`} />
          ))}
          <circle r={4} fill="#F59E0B" />
        </g>
      );
    default:
      return null;
  }
}
