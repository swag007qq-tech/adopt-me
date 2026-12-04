import { Heart, ShoppingCart } from 'lucide-react';
import { RARITY_BADGES, type CatalogSlot } from '../data/products';

interface ProductCardProps {
  item: CatalogSlot;
  isFavorite: boolean;
  isCelebrating: boolean;
  cartQuantity: number;
  onAddToCart: (item: CatalogSlot) => void;
  onToggleFavorite: (item: CatalogSlot) => void;
}

export function ProductCard({
  item,
  isFavorite,
  isCelebrating,
  cartQuantity,
  onAddToCart,
  onToggleFavorite,
}: ProductCardProps) {
  const isOutOfStock = item.stock <= 0;
  const isMaxInCart = item.stock > 0 && cartQuantity >= item.stock;
  const isBuyDisabled = isOutOfStock || isMaxInCart;

  return (
    <article className="relative min-w-0">
      {/* Rainbow aura glow around the card during the 3s celebration */}
      {isCelebrating && (
        <div
          aria-hidden="true"
          className="rainbow-border-aura animate-rainbow-card-glow absolute -inset-[3px] rounded-[24px] sm:rounded-[27px] lg:rounded-[29px] blur-[2px] pointer-events-none z-0"
        />
      )}

      <div className="relative z-10 frosted-card rounded-[22px] sm:rounded-[24px] lg:rounded-[26px] p-2.5 sm:p-3.5 lg:p-4 flex flex-col items-center min-w-0 transition-transform duration-200 hover:-translate-y-0.5">
        {/* Tactile pastel showcase frame with optional photo & rarity badges */}
        <div className="relative w-full aspect-[1.24/1] rounded-[15px] sm:rounded-[18px] lg:rounded-[20px] bg-gradient-to-b from-[#faedfc]/95 via-[#f6e4f9]/90 to-[#f1dbf6]/88 border border-white/85 shadow-[inset_0_2px_6px_rgba(255,255,255,0.9),inset_0_-3px_8px_rgba(225,165,216,0.16)] overflow-hidden flex items-center justify-center">
          {item.imageUrl && (
            <img
              src={item.imageUrl}
              alt={item.name}
              decoding="async"
              className="w-full h-full object-cover select-none"
            />
          )}

          {item.rarities && item.rarities.length > 0 && (
            <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 flex items-center gap-1 z-10 pointer-events-none">
              {item.rarities.map((code) => (
                <img
                  key={code}
                  src={RARITY_BADGES[code].src}
                  alt={RARITY_BADGES[code].label}
                  width={26}
                  height={26}
                  decoding="async"
                  className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 object-contain drop-shadow-[0_2px_4px_rgba(140,60,120,0.3)]"
                />
              ))}
            </div>
          )}
        </div>

        {/* Product Name */}
        <h3
          title={item.name}
          className="mt-2 sm:mt-2.5 w-full text-center text-[12.5px] sm:text-[14px] lg:text-[15px] font-extrabold text-[#b84c8f] truncate px-0.5 leading-snug"
        >
          {item.name}
        </h3>

        {/* Price & Stock */}
        <p className="mt-0.5 sm:mt-1 text-[18px] sm:text-[21px] lg:text-[23px] font-extrabold text-[#ee6ab6] tabular-nums tracking-tight leading-none drop-shadow-[0_1px_1px_rgba(255,255,255,0.95)]">
          ₴{item.price}
        </p>
        <p className="mt-1 mb-2 sm:mb-2.5 text-[10.5px] sm:text-[11.5px] font-bold text-[#c26ca0] tabular-nums">
          {isOutOfStock ? 'Нет в наличии' : `В наличии: ${item.stock} шт.`}
        </p>

        {/* Action row */}
        <div className="w-full flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <button
            type="button"
            disabled={isBuyDisabled}
            onClick={() => onAddToCart(item)}
            className={`pink-gloss-btn flex-1 min-w-0 h-9 sm:h-10 lg:h-11 rounded-full px-2 sm:px-3.5 flex items-center justify-center gap-1.5 sm:gap-2 text-white font-bold text-[11.5px] sm:text-[13.5px] lg:text-[15px] whitespace-nowrap transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e257a6] ${
              isBuyDisabled
                ? 'opacity-55 cursor-not-allowed'
                : 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]'
            }`}
          >
            <ShoppingCart className="relative z-10 w-3.5 h-3.5 sm:w-4 sm:h-4 fill-white/30 shrink-0 drop-shadow-[0_1px_1px_rgba(204,70,152,0.3)]" />
            <span className="relative z-10 truncate drop-shadow-[0_1px_1px_rgba(204,70,152,0.3)]">
              {isOutOfStock ? 'Нет' : isMaxInCart ? `Макс. (${item.stock})` : 'Купить'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(item)}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}
            className={`card-heart-btn w-9 h-9 sm:w-10 sm:h-10 lg:w-11 lg:h-11 shrink-0 rounded-full flex items-center justify-center cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e257a6] ${
              isFavorite ? 'text-[#ee56ad]' : 'text-[#e56db3] hover:text-[#c74e95]'
            }`}
          >
            <Heart
              className={`w-4 h-4 sm:w-[18px] sm:h-[18px] transition-transform duration-150 ${
                isFavorite ? 'fill-[#ee56ad] scale-110' : ''
              }`}
            />
          </button>
        </div>
      </div>
    </article>
  );
}
