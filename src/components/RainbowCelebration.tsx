import type { CSSProperties } from 'react';
import { Heart, ShoppingCart } from 'lucide-react';

export interface CelebrationState {
  id: number;
  kind: 'cart' | 'favorite';
  price: number;
  key: number;
}

interface StarParticle {
  id: number;
  left: string;
  top: string;
  delay: string;
  tx: string;
  ty: string;
  color: string;
  size: string;
  kind: 'crystal' | 'sparkle' | 'heart';
}

interface GlitterSpeck {
  id: number;
  left: string;
  top: string;
  delay: string;
  size: string;
  color: string;
}

// Full-viewport stars, crystal sparkles & glossy hearts covering top, middle, bottom, left, right
const SCREEN_STARS: StarParticle[] = [
  { id: 1, left: '5%', top: '8%', delay: '0ms', tx: '12px', ty: '-18px', color: '#9cd9ff', size: 'w-7 h-7 sm:w-9 sm:h-9', kind: 'crystal' },
  { id: 2, left: '16%', top: '14%', delay: '140ms', tx: '-14px', ty: '-22px', color: '#ff96db', size: 'w-6 h-6 sm:w-8 sm:h-8', kind: 'heart' },
  { id: 3, left: '28%', top: '7%', delay: '60ms', tx: '16px', ty: '-16px', color: '#fff1a6', size: 'w-7 h-7 sm:w-8 sm:h-8', kind: 'crystal' },
  { id: 4, left: '42%', top: '11%', delay: '220ms', tx: '-10px', ty: '-20px', color: '#b4f4db', size: 'w-6 h-6 sm:w-8 sm:h-8', kind: 'sparkle' },
  { id: 5, left: '58%', top: '6%', delay: '90ms', tx: '14px', ty: '-18px', color: '#d7b5ff', size: 'w-7 h-7 sm:w-9 sm:h-9', kind: 'crystal' },
  { id: 6, left: '72%', top: '13%', delay: '180ms', tx: '-16px', ty: '-22px', color: '#ff90d8', size: 'w-6 h-6 sm:w-8 sm:h-8', kind: 'heart' },
  { id: 7, left: '86%', top: '9%', delay: '40ms', tx: '10px', ty: '-18px', color: '#9edbff', size: 'w-7 h-7 sm:w-9 sm:h-9', kind: 'crystal' },
  { id: 8, left: '93%', top: '20%', delay: '260ms', tx: '-12px', ty: '-20px', color: '#ffe89b', size: 'w-6 h-6 sm:w-7 sm:h-7', kind: 'sparkle' },

  { id: 9, left: '7%', top: '28%', delay: '160ms', tx: '16px', ty: '-22px', color: '#ffd0a6', size: 'w-6 h-6 sm:w-8 sm:h-8', kind: 'sparkle' },
  { id: 10, left: '22%', top: '31%', delay: '290ms', tx: '-12px', ty: '-24px', color: '#9edbff', size: 'w-7 h-7 sm:w-9 sm:h-9', kind: 'crystal' },
  { id: 11, left: '36%', top: '25%', delay: '110ms', tx: '14px', ty: '-18px', color: '#ff94da', size: 'w-6 h-6 sm:w-7 sm:h-7', kind: 'heart' },
  { id: 12, left: '52%', top: '27%', delay: '320ms', tx: '-14px', ty: '-22px', color: '#fff2ae', size: 'w-8 h-8 sm:w-10 sm:h-10', kind: 'crystal' },
  { id: 13, left: '66%', top: '30%', delay: '150ms', tx: '18px', ty: '-20px', color: '#b0f2d8', size: 'w-6 h-6 sm:w-8 sm:h-8', kind: 'crystal' },
  { id: 14, left: '80%', top: '26%', delay: '240ms', tx: '-16px', ty: '-22px', color: '#d9b8ff', size: 'w-7 h-7 sm:w-8 sm:h-8', kind: 'sparkle' },

  { id: 15, left: '4%', top: '48%', delay: '80ms', tx: '14px', ty: '-24px', color: '#ff8fd6', size: 'w-7 h-7 sm:w-8 sm:h-8', kind: 'heart' },
  { id: 16, left: '15%', top: '53%', delay: '210ms', tx: '-18px', ty: '-20px', color: '#9cd9ff', size: 'w-6 h-6 sm:w-8 sm:h-8', kind: 'crystal' },
  { id: 17, left: '31%', top: '46%', delay: '350ms', tx: '12px', ty: '-26px', color: '#ffe89e', size: 'w-7 h-7 sm:w-9 sm:h-9', kind: 'crystal' },
  { id: 18, left: '46%', top: '50%', delay: '130ms', tx: '-16px', ty: '-24px', color: '#ffffff', size: 'w-7 h-7 sm:w-9 sm:h-9', kind: 'sparkle' },
  { id: 19, left: '63%', top: '45%', delay: '280ms', tx: '18px', ty: '-22px', color: '#ff96dc', size: 'w-6 h-6 sm:w-8 sm:h-8', kind: 'heart' },
  { id: 20, left: '77%', top: '52%', delay: '70ms', tx: '-14px', ty: '-26px', color: '#a8f0d6', size: 'w-7 h-7 sm:w-9 sm:h-9', kind: 'crystal' },
  { id: 21, left: '91%', top: '47%', delay: '190ms', tx: '-12px', ty: '-22px', color: '#9fdcff', size: 'w-7 h-7 sm:w-9 sm:h-9', kind: 'crystal' },

  { id: 22, left: '9%', top: '69%', delay: '120ms', tx: '18px', ty: '-28px', color: '#d7b5ff', size: 'w-7 h-7 sm:w-9 sm:h-9', kind: 'crystal' },
  { id: 23, left: '24%', top: '74%', delay: '300ms', tx: '-14px', ty: '-24px', color: '#ff92d8', size: 'w-6 h-6 sm:w-8 sm:h-8', kind: 'heart' },
  { id: 24, left: '39%', top: '68%', delay: '40ms', tx: '16px', ty: '-26px', color: '#9cd9ff', size: 'w-8 h-8 sm:w-10 sm:h-10', kind: 'crystal' },
  { id: 25, left: '54%', top: '72%', delay: '220ms', tx: '-18px', ty: '-28px', color: '#ffeb9a', size: 'w-7 h-7 sm:w-9 sm:h-9', kind: 'crystal' },
  { id: 26, left: '69%', top: '67%', delay: '100ms', tx: '14px', ty: '-24px', color: '#ffb8e6', size: 'w-6 h-6 sm:w-8 sm:h-8', kind: 'heart' },
  { id: 27, left: '84%', top: '71%', delay: '260ms', tx: '-16px', ty: '-26px', color: '#b4f4db', size: 'w-7 h-7 sm:w-9 sm:h-9', kind: 'sparkle' },

  { id: 28, left: '6%', top: '87%', delay: '170ms', tx: '16px', ty: '-32px', color: '#ffe599', size: 'w-6 h-6 sm:w-8 sm:h-8', kind: 'crystal' },
  { id: 29, left: '20%', top: '90%', delay: '60ms', tx: '-12px', ty: '-28px', color: '#b2f2da', size: 'w-6 h-6 sm:w-8 sm:h-8', kind: 'sparkle' },
  { id: 30, left: '35%', top: '86%', delay: '240ms', tx: '18px', ty: '-30px', color: '#ff96dc', size: 'w-7 h-7 sm:w-8 sm:h-8', kind: 'heart' },
  { id: 31, left: '51%', top: '89%', delay: '110ms', tx: '-14px', ty: '-30px', color: '#9edbff', size: 'w-7 h-7 sm:w-9 sm:h-9', kind: 'crystal' },
  { id: 32, left: '67%', top: '85%', delay: '310ms', tx: '14px', ty: '-28px', color: '#d7b5ff', size: 'w-7 h-7 sm:w-9 sm:h-9', kind: 'crystal' },
  { id: 33, left: '82%', top: '88%', delay: '140ms', tx: '-16px', ty: '-32px', color: '#ff8fd5', size: 'w-6 h-6 sm:w-8 sm:h-8', kind: 'heart' },
  { id: 34, left: '93%', top: '82%', delay: '200ms', tx: '-12px', ty: '-26px', color: '#fff3b8', size: 'w-6 h-6 sm:w-8 sm:h-8', kind: 'crystal' },
];

// Fine sparkling glitter specks ("блестяшки") all over the screen
const GLITTER_SPECKS: GlitterSpeck[] = [
  { id: 1, left: '11%', top: '18%', delay: '80ms', size: 'w-3 h-3', color: '#ffffff' },
  { id: 2, left: '21%', top: '9%', delay: '420ms', size: 'w-3.5 h-3.5', color: '#a8e0ff' },
  { id: 3, left: '33%', top: '19%', delay: '240ms', size: 'w-3 h-3', color: '#ffb5e8' },
  { id: 4, left: '47%', top: '16%', delay: '560ms', size: 'w-4 h-4', color: '#fff4b0' },
  { id: 5, left: '62%', top: '18%', delay: '160ms', size: 'w-3 h-3', color: '#ffffff' },
  { id: 6, left: '76%', top: '8%', delay: '480ms', size: 'w-3.5 h-3.5', color: '#b4f5de' },
  { id: 7, left: '89%', top: '16%', delay: '300ms', size: 'w-3 h-3', color: '#e1c4ff' },
  { id: 8, left: '13%', top: '38%', delay: '520ms', size: 'w-3.5 h-3.5', color: '#fff2ab' },
  { id: 9, left: '27%', top: '41%', delay: '120ms', size: 'w-3 h-3', color: '#ffffff' },
  { id: 10, left: '41%', top: '37%', delay: '640ms', size: 'w-4 h-4', color: '#9cd9ff' },
  { id: 11, left: '57%', top: '39%', delay: '360ms', size: 'w-3 h-3', color: '#ff9ee0' },
  { id: 12, left: '71%', top: '38%', delay: '200ms', size: 'w-3.5 h-3.5', color: '#ffffff' },
  { id: 13, left: '87%', top: '36%', delay: '600ms', size: 'w-3 h-3', color: '#b6f4dc' },
  { id: 14, left: '8%', top: '59%', delay: '400ms', size: 'w-3.5 h-3.5', color: '#a6deff' },
  { id: 15, left: '20%', top: '63%', delay: '180ms', size: 'w-3 h-3', color: '#ffffff' },
  { id: 16, left: '35%', top: '58%', delay: '500ms', size: 'w-4 h-4', color: '#ffd6a8' },
  { id: 17, left: '49%', top: '62%', delay: '280ms', size: 'w-3 h-3', color: '#e2c2ff' },
  { id: 18, left: '60%', top: '59%', delay: '680ms', size: 'w-3.5 h-3.5', color: '#ffffff' },
  { id: 19, left: '74%', top: '61%', delay: '140ms', size: 'w-3 h-3', color: '#ff9ce0' },
  { id: 20, left: '89%', top: '60%', delay: '440ms', size: 'w-4 h-4', color: '#9edbff' },
  { id: 21, left: '14%', top: '81%', delay: '320ms', size: 'w-3 h-3', color: '#ffffff' },
  { id: 22, left: '29%', top: '83%', delay: '580ms', size: 'w-3.5 h-3.5', color: '#fff0a6' },
  { id: 23, left: '44%', top: '79%', delay: '220ms', size: 'w-3 h-3', color: '#b6f4dc' },
  { id: 24, left: '59%', top: '82%', delay: '520ms', size: 'w-4 h-4', color: '#ffb5e7' },
  { id: 25, left: '75%', top: '79%', delay: '100ms', size: 'w-3 h-3', color: '#ffffff' },
  { id: 26, left: '88%', top: '77%', delay: '460ms', size: 'w-3.5 h-3.5', color: '#d7b5ff' },
];

export function RainbowCelebration({ celebration }: { celebration: CelebrationState | null }) {
  if (!celebration) return null;

  const isFavorite = celebration.kind === 'favorite';

  return (
    <div
      key={celebration.key}
      aria-live="polite"
      className="fixed inset-0 z-50 pointer-events-none overflow-hidden flex items-end sm:items-start justify-center p-4 sm:pt-20"
    >
      {/* Full-screen iridescent rainbow light prism wash & diagonal light beams */}
      <div className="absolute inset-0 animate-rainbow-card-glow bg-[radial-gradient(circle_at_25%_25%,rgba(255,188,236,0.34)_0%,transparent_48%),radial-gradient(circle_at_78%_30%,rgba(164,228,255,0.32)_0%,transparent_48%),radial-gradient(circle_at_50%_75%,rgba(255,240,175,0.28)_0%,transparent_54%),radial-gradient(circle_at_80%_80%,rgba(216,184,255,0.3)_0%,transparent_48%)]" />

      <div
        aria-hidden="true"
        className="animate-rainbow-beam absolute -inset-x-1/3 -inset-y-1/4 bg-[linear-gradient(115deg,transparent_12%,rgba(255,165,225,0.28)_24%,rgba(255,224,160,0.26)_36%,rgba(176,246,216,0.26)_48%,rgba(162,222,255,0.3)_60%,rgba(218,176,255,0.28)_72%,transparent_86%)] blur-2xl"
      />

      {/* Sweeping luminous pastel rainbow arcs across the viewport */}
      <svg
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full"
        fill="none"
      >
        <defs>
          <filter id="rainbowSoftGlow" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="10" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g filter="url(#rainbowSoftGlow)" strokeLinecap="round" strokeDasharray="1800">
          <path d="M -80 610 Q 600 -40 1280 610" stroke="#ff9fe0" strokeOpacity="0.65" strokeWidth="26" className="animate-rainbow-arc" />
          <path d="M -80 640 Q 600 -10 1280 640" stroke="#ffd0a8" strokeOpacity="0.62" strokeWidth="24" className="animate-rainbow-arc" style={{ animationDelay: '50ms' }} />
          <path d="M -80 670 Q 600 20 1280 670" stroke="#fff0a6" strokeOpacity="0.65" strokeWidth="24" className="animate-rainbow-arc" style={{ animationDelay: '100ms' }} />
          <path d="M -80 700 Q 600 50 1280 700" stroke="#b6f3d8" strokeOpacity="0.62" strokeWidth="24" className="animate-rainbow-arc" style={{ animationDelay: '150ms' }} />
          <path d="M -80 730 Q 600 80 1280 730" stroke="#a2dcff" strokeOpacity="0.65" strokeWidth="24" className="animate-rainbow-arc" style={{ animationDelay: '200ms' }} />
          <path d="M -80 760 Q 600 110 1280 760" stroke="#d7b5ff" strokeOpacity="0.6" strokeWidth="24" className="animate-rainbow-arc" style={{ animationDelay: '250ms' }} />
        </g>
      </svg>

      {/* Fine diamond glitter specks all across the screen */}
      {GLITTER_SPECKS.map((g) => (
        <svg
          key={`glitter-${g.id}`}
          viewBox="0 0 24 24"
          aria-hidden="true"
          style={{ left: g.left, top: g.top, animationDelay: g.delay }}
          className={`absolute ${g.size} animate-rainbow-glitter drop-shadow-[0_0_8px_rgba(255,255,255,0.95)]`}
          fill="none"
        >
          <path
            d="M12 0L14.3 9.7L24 12L14.3 14.3L12 24L9.7 14.3L0 12L9.7 9.7L12 0Z"
            fill={g.color}
          />
        </svg>
      ))}

      {/* Large crystal 4-point rainbow stars, sparkles & hearts across the entire viewport */}
      {SCREEN_STARS.map((p) => {
        const style = {
          left: p.left,
          top: p.top,
          animationDelay: p.delay,
          '--tx': p.tx,
          '--ty': p.ty,
        } as CSSProperties;

        if (p.kind === 'heart') {
          return (
            <svg
              key={p.id}
              viewBox="0 0 32 30"
              aria-hidden="true"
              style={style}
              className={`absolute ${p.size} animate-rainbow-particle drop-shadow-[0_0_10px_rgba(255,150,220,0.75)]`}
              fill="none"
            >
              <path
                d="M16 28C16 28 3 19.5 3 10.2C3 5.7 6.5 2 10.8 2C13.3 2 15.5 3.3 16 5.2C16.5 3.3 18.7 2 21.2 2C25.5 2 29 5.7 29 10.2C29 19.5 16 28 16 28Z"
                fill={p.color}
                stroke="#ffffff"
                strokeWidth="1.6"
              />
              <ellipse cx="10.5" cy="8.5" rx="2.6" ry="1.4" transform="rotate(-28 10.5 8.5)" fill="#ffffff" fillOpacity="0.7" />
            </svg>
          );
        }

        return (
          <svg
            key={p.id}
            viewBox="0 0 36 36"
            aria-hidden="true"
            style={style}
            className={`absolute ${p.size} ${
              p.kind === 'crystal' ? 'animate-rainbow-twinkle' : 'animate-rainbow-particle'
            } drop-shadow-[0_0_12px_rgba(255,255,255,0.95)]`}
            fill="none"
          >
            <path
              d="M18 1C19.6 11.4 24.6 16.4 35 18C24.6 19.6 19.6 24.6 18 35C16.4 24.6 11.4 19.6 1 18C11.4 16.4 16.4 11.4 18 1Z"
              fill={p.color}
              stroke="#ffffff"
              strokeWidth="1.6"
            />
            <path
              d="M18 8C18.8 14.2 21.8 17.2 28 18C21.8 18.8 18.8 21.8 18 28C17.2 21.8 14.2 18.8 8 18C14.2 17.2 17.2 14.2 18 8Z"
              fill="#ffffff"
              fillOpacity="0.85"
            />
          </svg>
        );
      })}

      {/* Rainbow prism confirmation pill */}
      <div className="relative animate-rainbow-toast mb-4 sm:mb-0 max-w-full">
        <div className="rainbow-border-aura p-[2.5px] rounded-full shadow-[0_14px_38px_-4px_rgba(228,118,200,0.52)]">
          <div className="frosted-pill rounded-full px-4 sm:px-6 py-2.5 sm:py-3 flex items-center gap-2.5 sm:gap-3">
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full pink-gloss-btn flex items-center justify-center text-white shrink-0">
              {isFavorite ? (
                <Heart className="relative z-10 w-4 h-4 sm:w-[18px] sm:h-[18px] fill-white" />
              ) : (
                <ShoppingCart className="relative z-10 w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              )}
            </span>

            <div className="flex items-center gap-2 text-[13px] sm:text-[15px] font-extrabold text-[#c84696] whitespace-nowrap">
              <span>{isFavorite ? 'Добавлено в избранное!' : 'Добавлено в корзину!'}</span>
              <span className="text-[#ef6ab6] tabular-nums">₴{celebration.price}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
