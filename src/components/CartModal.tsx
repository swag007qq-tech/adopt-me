import { useEffect } from 'react';
import { Minus, Plus, ShoppingBag, ShoppingCart, Trash2, X } from 'lucide-react';
import { RARITY_BADGES, type CatalogSlot } from '../data/products';

export interface CartEntry {
  item: CatalogSlot;
  quantity: number;
}

interface CartModalProps {
  isOpen: boolean;
  items: CartEntry[];
  onClose: () => void;
  onUpdateQuantity: (id: number, delta: number) => void;
  onRemoveItem: (id: number) => void;
  onClearCart: () => void;
  onCheckout: () => void;
}

export function CartModal({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onCheckout,
}: CartModalProps) {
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

  const totalCount = items.reduce((sum, entry) => sum + entry.quantity, 0);
  const totalPrice = items.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#f3b8e8]/45 backdrop-blur-md"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="animate-cart-modal frosted-card relative w-full max-w-[460px] sm:max-w-[520px] max-h-[88dvh] rounded-[28px] sm:rounded-[34px] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-3 border-b border-white/75 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full pink-gloss-btn flex items-center justify-center text-white shrink-0">
              <ShoppingCart className="relative z-10 w-4 h-4 sm:w-5 sm:h-5" />
            </span>
            <div className="min-w-0">
              <h2
                id="cart-modal-title"
                className="text-[19px] sm:text-[22px] font-black text-[#e657ac] leading-tight truncate"
              >
                Корзина
              </h2>
              <p className="text-[12px] sm:text-[13px] font-bold text-[#c671a5] tabular-nums">
                {totalCount > 0 ? `${totalCount} шт. · ₴${totalPrice}` : 'Товары не выбраны'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть корзину"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/95 border border-[#f5c7e6] shadow-[0_6px_16px_-3px_rgba(218,118,192,0.34)] flex items-center justify-center text-[#ee62b6] hover:text-[#d4449a] shrink-0 cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e257a6]"
          >
            <X className="w-5 h-5" strokeWidth={3} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto min-h-0 px-4 sm:px-6 py-4">
          {items.length === 0 ? (
            <div className="py-8 sm:py-10 flex flex-col items-center text-center gap-3">
              <span className="w-16 h-16 rounded-full frosted-pill flex items-center justify-center text-[#e472b5]">
                <ShoppingBag className="w-7 h-7" />
              </span>
              <p className="text-[16px] sm:text-[18px] font-extrabold text-[#d457a1]">
                Ваша корзина пока пуста
              </p>
              <p className="text-[13px] sm:text-[14px] font-semibold text-[#ba75a2] max-w-[280px]">
                Нажмите «Купить» на любом товаре из каталога, чтобы добавить его сюда.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="pink-gloss-btn mt-2 h-10 sm:h-11 px-7 rounded-full text-white font-bold text-[14px] sm:text-[15px] cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:scale-95"
              >
                <span className="relative z-10">К каталогу</span>
              </button>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {items.map(({ item, quantity }) => {
                const atStockLimit = quantity >= item.stock;
                return (
                  <li
                    key={item.id}
                    className="rounded-[20px] bg-white/75 border border-white/90 p-2.5 sm:p-3 flex items-center gap-3 shadow-[0_6px_16px_-6px_rgba(220,124,192,0.22)]"
                  >
                    {/* Pastel preview box with optional photo */}
                    <div className="relative w-14 h-12 sm:w-16 sm:h-14 rounded-[14px] bg-gradient-to-b from-[#faedfc] to-[#f1dbf6] border border-white shrink-0 overflow-hidden flex items-center justify-center">
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p className="text-[14px] sm:text-[15px] font-extrabold text-[#b84c8f] truncate">
                          {item.name}
                        </p>
                        {item.rarities && item.rarities.length > 0 && (
                          <span className="flex items-center gap-0.5 shrink-0">
                            {item.rarities.map((code) => (
                              <img
                                key={code}
                                src={RARITY_BADGES[code].src}
                                alt={RARITY_BADGES[code].label}
                                width={16}
                                height={16}
                                className="w-4 h-4 object-contain"
                              />
                            ))}
                          </span>
                        )}
                      </div>
                      <p className="text-[14px] sm:text-[16px] font-black text-[#ee6ab6] tabular-nums leading-tight">
                        ₴{item.price * quantity}
                      </p>
                      <p className="text-[11px] font-bold text-[#c26ca0] tabular-nums">
                        В наличии: {item.stock} шт.
                      </p>
                    </div>

                    {/* Quantity steppers */}
                    <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, -1)}
                        aria-label="Уменьшить количество"
                        className="card-heart-btn w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#df5ca8] cursor-pointer active:scale-95"
                      >
                        <Minus className="w-3.5 h-3.5" strokeWidth={2.8} />
                      </button>
                      <span className="min-w-[20px] text-center text-[13px] sm:text-[14px] font-extrabold text-[#b84c8f] tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        disabled={atStockLimit}
                        onClick={() => onUpdateQuantity(item.id, 1)}
                        aria-label="Увеличить количество"
                        title={atStockLimit ? `Максимум в наличии: ${item.stock} шт.` : undefined}
                        className={`card-heart-btn w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#df5ca8] ${
                          atStockLimit
                            ? 'opacity-40 cursor-not-allowed'
                            : 'cursor-pointer active:scale-95'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={2.8} />
                      </button>
                    </div>

                  {/* Remove */}
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label="Удалить товар"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#da79b2] hover:text-[#c7428f] hover:bg-pink-50 shrink-0 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-white/75 bg-white/40 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[15px] sm:text-[16px] font-extrabold text-[#b84c8f]">
                Итого:
              </span>
              <span className="text-[20px] sm:text-[23px] font-black text-[#ee6ab6] tabular-nums">
                ₴{totalPrice}
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={onClearCart}
                className="frosted-pill h-10 sm:h-11 px-4 rounded-full text-[13px] sm:text-[14px] font-bold text-[#cf62a1] hover:text-[#b44385] whitespace-nowrap cursor-pointer transition-transform duration-150 active:scale-95"
              >
                Очистить
              </button>

              <button
                type="button"
                onClick={onCheckout}
                className="pink-gloss-btn flex-1 h-10 sm:h-11 px-5 rounded-full text-white font-bold text-[14px] sm:text-[15.5px] whitespace-nowrap cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <span className="relative z-10">Оформить заказ</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
