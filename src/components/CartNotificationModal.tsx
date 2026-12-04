import { useEffect } from 'react';
import { ShoppingCart, X } from 'lucide-react';

interface CartNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGoToCart: () => void;
}

export function CartNotificationModal({ isOpen, onClose, onGoToCart }: CartNotificationModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-added-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#f3b8e8]/45 backdrop-blur-md"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="animate-cart-modal relative w-full max-w-[360px] min-[400px]:max-w-[400px] sm:max-w-[460px] aspect-[1006/904] rounded-[30px] sm:rounded-[38px] overflow-hidden border-2 border-white/95 shadow-[0_24px_60px_-10px_rgba(220,108,188,0.5),0_0_26px_rgba(255,255,255,0.65)]"
      >
        {/* Exact 3D unicorn-in-cart, rainbow, clouds, hearts & stars background */}
        <img
          src="/assets/cart-modal-bg.webp"
          alt="Единорог в розовой корзинке"
          width={800}
          height={719}
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
        />

        {/* Top-right close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть уведомление"
          className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white/95 border border-[#f5c7e6] shadow-[0_6px_16px_-3px_rgba(218,118,192,0.38)] flex items-center justify-center text-[#ee62b6] hover:text-[#d4449a] cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e257a6]"
        >
          <X className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={3.2} />
        </button>

        {/* Bottom message & CTA positioned in the clean lower cloud region */}
        <div className="absolute inset-x-0 bottom-0 h-[40%] z-10 flex flex-col items-center justify-center px-4 pb-3 sm:pb-5 text-center">
          <h2
            id="cart-added-title"
            className="text-[20px] min-[380px]:text-[23px] sm:text-[29px] font-black leading-[1.12] tracking-tight text-[#f35bb5] drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]"
          >
            Товар добавлен
            <span className="flex items-center justify-center gap-1.5 sm:gap-2">
              <span>в корзину!</span>
              <svg
                viewBox="0 0 36 33"
                aria-hidden="true"
                className="w-5 h-5 min-[380px]:w-6 min-[380px]:h-6 sm:w-7 sm:h-7 inline-block drop-shadow-[0_3px_6px_rgba(240,108,190,0.38)]"
                fill="none"
              >
                <defs>
                  <linearGradient id="cartInlineHeart" x1="8" y1="3" x2="28" y2="30" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#ffc2eb" />
                    <stop offset="55%" stopColor="#ff89d2" />
                    <stop offset="100%" stopColor="#f068bd" />
                  </linearGradient>
                </defs>
                <path
                  d="M18 31C18 31 3 21.5 3 11.2C3 6.2 7 2.2 11.8 2.2C14.7 2.2 17.1 3.7 18 5.8C18.9 3.7 21.3 2.2 24.2 2.2C29 2.2 33 6.2 33 11.2C33 21.5 18 31 18 31Z"
                  fill="url(#cartInlineHeart)"
                  stroke="#ffe2f5"
                  strokeWidth="1.4"
                />
                <ellipse
                  cx="11"
                  cy="9.2"
                  rx="3.2"
                  ry="1.8"
                  transform="rotate(-28 11 9.2)"
                  fill="white"
                  fillOpacity="0.65"
                />
              </svg>
            </span>
          </h2>

          <button
            type="button"
            onClick={onGoToCart}
            className="pink-gloss-btn mt-2.5 sm:mt-3.5 h-10 min-[380px]:h-11 sm:h-[52px] px-6 min-[380px]:px-8 sm:px-10 rounded-full flex items-center justify-center gap-2 sm:gap-2.5 text-white font-bold text-[13.5px] min-[380px]:text-[15px] sm:text-[18px] whitespace-nowrap cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e257a6]"
          >
            <ShoppingCart className="relative z-10 w-4 h-4 sm:w-5 sm:h-5 shrink-0 drop-shadow-[0_1px_1px_rgba(204,70,152,0.3)]" />
            <span className="relative z-10 drop-shadow-[0_1px_1px_rgba(204,70,152,0.3)]">
              Перейти в корзину
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
