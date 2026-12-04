import { Crown, Heart, Home, MessageSquareMore, Shield, ShoppingCart } from 'lucide-react';

export type MainTab = 'home' | 'reviews';

interface CategoryTabsProps {
  activeTab: MainTab;
  onTabChange: (tab: MainTab) => void;
  className?: string;
}

export function CategoryTabs({ activeTab, onTabChange, className = '' }: CategoryTabsProps) {
  const isHome = activeTab === 'home';
  const isReviews = activeTab === 'reviews';

  return (
    <nav
      aria-label="Основные разделы"
      className={`frosted-pill rounded-full p-1 sm:p-1.5 inline-flex items-center gap-1 max-w-full ${className}`}
    >
      <button
        type="button"
        onClick={() => onTabChange('home')}
        aria-current={isHome ? 'page' : undefined}
        className={`rounded-full px-4 sm:px-6 lg:px-7 py-1.5 sm:py-2 lg:py-2.5 flex items-center gap-1.5 sm:gap-2 text-[13px] sm:text-[15px] lg:text-[16px] whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e257a6] ${
          isHome
            ? 'active-tab-pill font-extrabold text-[#df5ca8] hover:-translate-y-0.5'
            : 'font-bold text-[#e273b5] hover:text-[#c74f97] hover:bg-white/40'
        }`}
      >
        <Home
          className={`relative z-10 w-4 h-4 sm:w-[19px] sm:h-[19px] shrink-0 ${
            isHome ? 'text-[#e664b0] fill-[#e664b0]' : 'text-[#e573b7]'
          }`}
        />
        <span className="relative z-10">Главная</span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange('reviews')}
        aria-current={isReviews ? 'page' : undefined}
        className={`rounded-full px-4 sm:px-6 lg:px-7 py-1.5 sm:py-2 lg:py-2.5 flex items-center gap-1.5 sm:gap-2 text-[13px] sm:text-[15px] lg:text-[16px] whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e257a6] ${
          isReviews
            ? 'active-tab-pill font-extrabold text-[#df5ca8] hover:-translate-y-0.5'
            : 'font-bold text-[#e273b5] hover:text-[#c74f97] hover:bg-white/40'
        }`}
      >
        <MessageSquareMore
          className={`relative z-10 w-4 h-4 sm:w-[19px] sm:h-[19px] shrink-0 ${
            isReviews ? 'text-[#e664b0]' : 'text-[#e573b7]'
          }`}
        />
        <span className="relative z-10">Отзывы</span>
      </button>
    </nav>
  );
}

interface AdminLoginButtonProps {
  isAdmin: boolean;
  onClick: () => void;
}

export function AdminLoginButton({ isAdmin, onClick }: AdminLoginButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="admin-pink-glass rounded-full px-2.5 py-1.5 sm:px-4 sm:py-2 flex items-center gap-1.5 sm:gap-2.5 text-[#d44b9b] hover:text-[#ba3884] shrink-0 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e257a6]"
    >
      <span className="relative z-10 flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 shrink-0">
        <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-[#df58a7] stroke-[2]" />
        <Crown className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#df58a7] fill-[#df58a7] absolute" />
      </span>
      <span className="relative z-10 text-left text-[10px] min-[390px]:text-[11px] sm:text-[13px] font-bold leading-[1.15] drop-shadow-[0_1px_2px_rgba(255,255,255,0.75)]">
        {isAdmin ? (
          <>
            Панель
            <br />
            администратора
          </>
        ) : (
          <>
            Войти как
            <br />
            администратор
          </>
        )}
      </span>
    </button>
  );
}

interface ActionButtonsProps {
  cartCount: number;
  favoriteCount: number;
  onOpenCart: () => void;
  onOpenFavorites: () => void;
}

export function ActionButtons({
  cartCount,
  favoriteCount,
  onOpenCart,
  onOpenFavorites,
}: ActionButtonsProps) {
  return (
    <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
      <button
        type="button"
        onClick={onOpenCart}
        className="frosted-pill rounded-full px-2 min-[375px]:px-2.5 py-2 sm:px-4 sm:py-2.5 lg:px-5 flex items-center gap-1 sm:gap-2 text-[11px] min-[390px]:text-[12px] sm:text-[14px] lg:text-[15px] font-bold text-[#df68af] hover:text-[#c44e94] whitespace-nowrap shrink-0 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e257a6]"
      >
        <ShoppingCart className="w-3.5 h-3.5 sm:w-[17px] sm:h-[17px] text-[#e472b5] shrink-0" />
        <span>Корзина</span>
        {cartCount > 0 && (
          <span className="min-w-[16px] h-4 px-1 rounded-full bg-[#ff87cf] text-white text-[10px] sm:text-[11px] font-black leading-4 text-center tabular-nums">
            {cartCount}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={onOpenFavorites}
        className="frosted-pill rounded-full px-2 min-[375px]:px-2.5 py-2 sm:px-4 sm:py-2.5 lg:px-5 flex items-center gap-1 sm:gap-2 text-[11px] min-[390px]:text-[12px] sm:text-[14px] lg:text-[15px] font-bold text-[#df68af] hover:text-[#c44e94] whitespace-nowrap shrink-0 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e257a6]"
      >
        <Heart
          className={`w-3.5 h-3.5 sm:w-[17px] sm:h-[17px] text-[#e472b5] shrink-0 ${
            favoriteCount > 0 ? 'fill-[#e472b5]/35' : ''
          }`}
        />
        <span>Избранное</span>
        {favoriteCount > 0 && (
          <span className="min-w-[16px] h-4 px-1 rounded-full bg-[#ff87cf] text-white text-[10px] sm:text-[11px] font-black leading-4 text-center tabular-nums">
            {favoriteCount}
          </span>
        )}
      </button>
    </div>
  );
}
