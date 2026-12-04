import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { ExternalLink, Heart, Sparkles, X } from 'lucide-react';
import type { CartEntry } from './CartModal';

interface OrderCheckoutOverlayProps {
  isOpen: boolean;
  orderItems: CartEntry[];
  onClose: () => void;
}

interface FallingPiece {
  id: number;
  left: string;
  delay: string;
  duration: string;
  dx: string;
  size: string;
  color: string;
  kind: 'star' | 'diamond' | 'heart';
}

const FALLING_PIECES: FallingPiece[] = [
  { id: 1, left: '4%', delay: '0ms', duration: '2600ms', dx: '18px', size: 'w-6 h-6 sm:w-7 sm:h-7', color: '#9cd9ff', kind: 'star' },
  { id: 2, left: '9%', delay: '180ms', duration: '2400ms', dx: '-14px', size: 'w-4 h-4 sm:w-5 sm:h-5', color: '#ffffff', kind: 'diamond' },
  { id: 3, left: '14%', delay: '80ms', duration: '2800ms', dx: '22px', size: 'w-5 h-5 sm:w-6 sm:h-6', color: '#ff96db', kind: 'heart' },
  { id: 4, left: '19%', delay: '320ms', duration: '2500ms', dx: '-18px', size: 'w-6 h-6 sm:w-8 sm:h-8', color: '#fff1a6', kind: 'star' },
  { id: 5, left: '24%', delay: '120ms', duration: '2300ms', dx: '14px', size: 'w-4 h-4 sm:w-5 sm:h-5', color: '#b4f4db', kind: 'diamond' },
  { id: 6, left: '29%', delay: '440ms', duration: '2550ms', dx: '-20px', size: 'w-6 h-6 sm:w-7 sm:h-7', color: '#d7b5ff', kind: 'star' },
  { id: 7, left: '34%', delay: '40ms', duration: '2700ms', dx: '16px', size: 'w-5 h-5 sm:w-6 sm:h-6', color: '#ff8cd5', kind: 'diamond' },
  { id: 8, left: '39%', delay: '260ms', duration: '2450ms', dx: '-12px', size: 'w-7 h-7 sm:w-8 sm:h-8', color: '#9edbff', kind: 'star' },
  { id: 9, left: '44%', delay: '520ms', duration: '2400ms', dx: '20px', size: 'w-5 h-5 sm:w-6 sm:h-6', color: '#ff98dc', kind: 'heart' },
  { id: 10, left: '49%', delay: '140ms', duration: '2650ms', dx: '-16px', size: 'w-6 h-6 sm:w-7 sm:h-7', color: '#ffffff', kind: 'star' },
  { id: 11, left: '54%', delay: '360ms', duration: '2450ms', dx: '14px', size: 'w-4 h-4 sm:w-5 sm:h-5', color: '#ffe89b', kind: 'diamond' },
  { id: 12, left: '59%', delay: '60ms', duration: '2750ms', dx: '-22px', size: 'w-6 h-6 sm:w-8 sm:h-8', color: '#b0f2d8', kind: 'star' },
  { id: 13, left: '64%', delay: '480ms', duration: '2400ms', dx: '18px', size: 'w-5 h-5 sm:w-6 sm:h-6', color: '#ff90d8', kind: 'heart' },
  { id: 14, left: '69%', delay: '200ms', duration: '2550ms', dx: '-14px', size: 'w-4 h-4 sm:w-5 sm:h-5', color: '#a8e0ff', kind: 'diamond' },
  { id: 15, left: '74%', delay: '30ms', duration: '2800ms', dx: '20px', size: 'w-7 h-7 sm:w-8 sm:h-8', color: '#fff2aa', kind: 'star' },
  { id: 16, left: '79%', delay: '380ms', duration: '2500ms', dx: '-18px', size: 'w-5 h-5 sm:w-6 sm:h-6', color: '#e1c2ff', kind: 'diamond' },
  { id: 17, left: '84%', delay: '160ms', duration: '2650ms', dx: '14px', size: 'w-6 h-6 sm:w-7 sm:h-7', color: '#ff96dc', kind: 'star' },
  { id: 18, left: '89%', delay: '420ms', duration: '2450ms', dx: '-16px', size: 'w-5 h-5 sm:w-6 sm:h-6', color: '#ffffff', kind: 'diamond' },
  { id: 19, left: '94%', delay: '100ms', duration: '2700ms', dx: '-20px', size: 'w-6 h-6 sm:w-7 sm:h-7', color: '#9cd9ff', kind: 'star' },
  { id: 20, left: '12%', delay: '640ms', duration: '2350ms', dx: '16px', size: 'w-4 h-4 sm:w-5 sm:h-5', color: '#fff0a6', kind: 'diamond' },
  { id: 21, left: '27%', delay: '720ms', duration: '2250ms', dx: '-14px', size: 'w-5 h-5 sm:w-6 sm:h-6', color: '#ff8fd5', kind: 'heart' },
  { id: 22, left: '42%', delay: '580ms', duration: '2350ms', dx: '18px', size: 'w-5 h-5 sm:w-6 sm:h-6', color: '#b4f4db', kind: 'star' },
  { id: 23, left: '57%', delay: '680ms', duration: '2280ms', dx: '-16px', size: 'w-4 h-4 sm:w-5 sm:h-5', color: '#ffffff', kind: 'diamond' },
  { id: 24, left: '72%', delay: '600ms', duration: '2350ms', dx: '16px', size: 'w-6 h-6 sm:w-7 sm:h-7', color: '#d7b5ff', kind: 'star' },
  { id: 25, left: '87%', delay: '760ms', duration: '2220ms', dx: '-14px', size: 'w-5 h-5 sm:w-6 sm:h-6', color: '#ff96db', kind: 'heart' },
  { id: 26, left: '7%', delay: '840ms', duration: '2150ms', dx: '14px', size: 'w-5 h-5 sm:w-6 sm:h-6', color: '#9edbff', kind: 'star' },
  { id: 27, left: '36%', delay: '900ms', duration: '2100ms', dx: '-12px', size: 'w-4 h-4 sm:w-5 sm:h-5', color: '#ffe799', kind: 'diamond' },
  { id: 28, left: '66%', delay: '860ms', duration: '2140ms', dx: '12px', size: 'w-5 h-5 sm:w-6 sm:h-6', color: '#ff94da', kind: 'star' },
];

export function OrderCheckoutOverlay({
  isOpen,
  orderItems,
  onClose,
}: OrderCheckoutOverlayProps) {
  const [showFallbackButton, setShowFallbackButton] = useState(false);
  const linkRef = useRef<HTMLAnchorElement | null>(null);

  const telegramUrl = useMemo(() => {
    const base = 'https://t.me/marxxlvs';
    if (orderItems.length === 0) {
      return `${base}?text=${encodeURIComponent('Здравствуйте, хочу купить товары на сумму: 0 грн')}`;
    }
    const itemsList = orderItems
      .map(({ item, quantity }) =>
        quantity > 1 ? `${item.name} (${quantity} шт.)` : item.name
      )
      .join(', ');
    const total = orderItems.reduce((sum, { item, quantity }) => sum + item.price * quantity, 0);
    const text = `Здравствуйте, хочу купить ${itemsList} на сумму: ${total} грн`;
    return `${base}?text=${encodeURIComponent(text)}`;
  }, [orderItems]);

  useEffect(() => {
    if (!isOpen) {
      setShowFallbackButton(false);
      return;
    }
    setShowFallbackButton(false);

    const timer = window.setTimeout(() => {
      let isInIframe = false;
      try {
        isInIframe = window.self !== window.top;
      } catch {
        isInIframe = true;
      }

      if (!isInIframe) {
        window.location.assign(telegramUrl);
      } else if (linkRef.current) {
        linkRef.current.click();
      }

      setShowFallbackButton(true);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [isOpen, telegramUrl]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-status-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#f3b8e8]/50 backdrop-blur-md overflow-hidden"
    >
      {/* Hidden anchor for automatic new-tab opening when embedded in an iframe */}
      <a
        ref={linkRef}
        href={telegramUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="sr-only"
      >
        @marxxlvs
      </a>

      {/* Falling stars & glitter shower from top of screen */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden">
        {FALLING_PIECES.map((piece) => {
          const style = {
            left: piece.left,
            top: '-8%',
            animationDelay: piece.delay,
            '--fall-dur': piece.duration,
            '--dx': piece.dx,
          } as CSSProperties;

          if (piece.kind === 'heart') {
            return (
              <svg
                key={piece.id}
                viewBox="0 0 32 30"
                style={style}
                className={`absolute ${piece.size} animate-fall-stardust drop-shadow-[0_0_8px_rgba(255,150,220,0.7)]`}
                fill="none"
              >
                <path
                  d="M16 28C16 28 3 19.5 3 10.2C3 5.7 6.5 2 10.8 2C13.3 2 15.5 3.3 16 5.2C16.5 3.3 18.7 2 21.2 2C25.5 2 29 5.7 29 10.2C29 19.5 16 28 16 28Z"
                  fill={piece.color}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              </svg>
            );
          }

          if (piece.kind === 'diamond') {
            return (
              <svg
                key={piece.id}
                viewBox="0 0 24 24"
                style={style}
                className={`absolute ${piece.size} animate-fall-stardust drop-shadow-[0_0_8px_rgba(255,255,255,0.95)]`}
                fill="none"
              >
                <path
                  d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z"
                  fill={piece.color}
                />
              </svg>
            );
          }

          return (
            <svg
              key={piece.id}
              viewBox="0 0 36 36"
              style={style}
              className={`absolute ${piece.size} animate-fall-stardust drop-shadow-[0_0_10px_rgba(255,255,255,0.95)]`}
              fill="none"
            >
              <path
                d="M18 1C19.6 11.4 24.6 16.4 35 18C24.6 19.6 19.6 24.6 18 35C16.4 24.6 11.4 19.6 1 18C11.4 16.4 16.4 11.4 18 1Z"
                fill={piece.color}
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <path
                d="M18 8C18.8 14.2 21.8 17.2 28 18C21.8 18.8 18.8 21.8 18 28C17.2 21.8 14.2 18.8 8 18C14.2 17.2 17.2 14.2 18 8Z"
                fill="#ffffff"
                fillOpacity="0.85"
              />
            </svg>
          );
        })}
      </div>

      {/* Clean centered frosted loading card */}
      <div className="relative z-10 w-full max-w-[340px] sm:max-w-[390px] animate-cart-modal">
        <div className="rainbow-border-aura p-[2.5px] rounded-[32px] shadow-[0_24px_60px_-10px_rgba(220,108,188,0.52)]">
          <div className="frosted-card rounded-[30px] px-6 py-7 sm:px-8 sm:py-8 flex flex-col items-center text-center relative">
            {showFallbackButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/95 border border-[#f5c7e6] flex items-center justify-center text-[#ee62b6] hover:text-[#d4449a] cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95"
              >
                <X className="w-4 h-4" strokeWidth={3} />
              </button>
            )}

            {/* Glowing spinning halo & sparkle emblem */}
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center mb-4">
              <div className="absolute inset-0 rounded-full rainbow-border-aura animate-spin-halo opacity-90 blur-[1px]" />
              <div className="relative w-[70px] h-[70px] sm:w-[84px] sm:h-[84px] rounded-full bg-white/95 flex items-center justify-center shadow-inner">
                {showFallbackButton ? (
                  <Heart className="w-8 h-8 sm:w-10 sm:h-10 text-[#ee62b6] fill-[#ff92d4]" />
                ) : (
                  <Sparkles className="w-8 h-8 sm:w-10 sm:h-10 text-[#ee62b6]" />
                )}
              </div>
            </div>

            <h2
              id="checkout-status-title"
              className="text-[22px] sm:text-[26px] font-black text-[#ee5eb3] leading-tight"
            >
              Оформляем заказ...
            </h2>

            {!showFallbackButton ? (
              <div className="w-full h-3 sm:h-3.5 mt-5 rounded-full bg-white/80 border border-white overflow-hidden p-0.5 shadow-inner">
                <div className="w-full h-full rounded-full rainbow-border-aura animate-checkout-progress" />
              </div>
            ) : (
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pink-gloss-btn mt-5 h-11 sm:h-12 px-7 rounded-full flex items-center justify-center gap-2 text-white font-bold text-[15px] sm:text-[16px] whitespace-nowrap transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <span className="relative z-10">@marxxlvs</span>
                <ExternalLink className="relative z-10 w-4 h-4 shrink-0" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
