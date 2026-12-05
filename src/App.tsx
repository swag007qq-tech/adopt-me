/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AdoptMeFloatingLogo } from './components/AdoptMeFloatingLogo';
import type { CartEntry } from './components/CartModal';
import { ActionButtons, AdminLoginButton, CategoryTabs, type MainTab } from './components/HeaderNav';
import { IntroLogoSplash } from './components/IntroLogoSplash';
import { PastelSkyBackground } from './components/PastelSkyBackground';
import { ProductCard } from './components/ProductCard';
import { SearchBar } from './components/SearchBar';
import type { CatalogSlot } from './data/products';

const AdminAuthModal = lazy(() =>
  import('./components/AdminAuthModal').then((m) => ({ default: m.AdminAuthModal }))
);
const AdminPanelModal = lazy(() =>
  import('./components/AdminPanelModal').then((m) => ({ default: m.AdminPanelModal }))
);
const CartModal = lazy(() =>
  import('./components/CartModal').then((m) => ({ default: m.CartModal }))
);
const CartNotificationModal = lazy(() =>
  import('./components/CartNotificationModal').then((m) => ({
    default: m.CartNotificationModal,
  }))
);
const FavoriteNotificationModal = lazy(() =>
  import('./components/FavoriteNotificationModal').then((m) => ({
    default: m.FavoriteNotificationModal,
  }))
);
const FavoritesModal = lazy(() =>
  import('./components/FavoritesModal').then((m) => ({ default: m.FavoritesModal }))
);
const OrderCheckoutOverlay = lazy(() =>
  import('./components/OrderCheckoutOverlay').then((m) => ({
    default: m.OrderCheckoutOverlay,
  }))
);
const ReviewsBlock = lazy(() =>
  import('./components/ReviewsBlock').then((m) => ({ default: m.ReviewsBlock }))
);

const SECONDARY_ASSETS = [
  '/assets/cart-modal-bg.webp',
  '/assets/favorite-modal-bg.webp',
  '/assets/reviews-puppy.webp',
];

export default function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [cartItems, setCartItems] = useState<CartEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
  const [isCartNoticeOpen, setIsCartNoticeOpen] = useState(false);
  const [isFavoriteNoticeOpen, setIsFavoriteNoticeOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  const [products, setProducts] = useState<CatalogSlot[]>([]);
  const [isProductsLoading, setIsProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [isAdminAuthOpen, setIsAdminAuthOpen] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [checkoutOrderItems, setCheckoutOrderItems] = useState<CartEntry[]>([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [showIntroSplash, setShowIntroSplash] = useState(true);

  const visitorSessionRef = useRef<string>(
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `v_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`
  );

  const handleProductsUpdated = (nextProducts: CatalogSlot[]) => {
    setProducts(nextProducts);
    setCartItems((prev) =>
      prev
        .map((entry) => {
          const updated = nextProducts.find((p) => p.id === entry.item.id);
          if (!updated || updated.stock <= 0) return null;
          return {
            item: updated,
            quantity: Math.min(entry.quantity, updated.stock),
          };
        })
        .filter((entry): entry is CartEntry => entry !== null)
    );
    setFavoriteIds((prev) => prev.filter((id) => nextProducts.some((p) => p.id === id)));
  };

  const applySyncedProductsRef = useRef(handleProductsUpdated);
  applySyncedProductsRef.current = handleProductsUpdated;

  const refreshProducts = () => {
    return fetch('/api/products', { cache: 'no-store' })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          products?: CatalogSlot[];
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || `Ошибка загрузки каталога (${res.status})`);
        }
        if (Array.isArray(data.products)) {
          setProductsError(null);
          applySyncedProductsRef.current(data.products);
        }
      })
      .catch((err) => {
        setProductsError(err instanceof Error ? err.message : 'Не удалось загрузить каталог');
      })
      .finally(() => {
        setIsProductsLoading(false);
      });
  };

  // Sync catalog from server API and subscribe to real-time WebSocket updates (with polling fallback on serverless)
  useEffect(() => {
    void refreshProducts();

    let disposed = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let keepaliveTimer: number | null = null;
    let pollTimer: number | null = null;
    let wsOpenedOnce = false;
    let wsFailures = 0;
    let backoffMs = 1000;

    const clearSocketTimers = () => {
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (keepaliveTimer !== null) {
        window.clearInterval(keepaliveTimer);
        keepaliveTimer = null;
      }
    };

    const stopPolling = () => {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const startPolling = () => {
      if (disposed || pollTimer !== null) return;
      pollTimer = window.setInterval(() => {
        if (document.visibilityState !== 'hidden') {
          void refreshProducts();
        }
      }, 4000);
    };

    const connectSocket = () => {
      if (disposed) return;
      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${wsProtocol}//${window.location.host}/ws`;

      try {
        socket = new WebSocket(wsUrl);
      } catch {
        startPolling();
        scheduleReconnect();
        return;
      }

      socket.onopen = () => {
        wsOpenedOnce = true;
        wsFailures = 0;
        backoffMs = 1000;
        clearSocketTimers();
        stopPolling();
        keepaliveTimer = window.setInterval(() => {
          if (socket && socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: 'ping' }));
          }
        }, 20000);
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(String(event.data)) as {
            type?: unknown;
            products?: unknown;
          };
          if (payload.type === 'products:sync' && Array.isArray(payload.products)) {
            applySyncedProductsRef.current(payload.products as CatalogSlot[]);
          }
        } catch {
          // Ignore malformed messages
        }
      };

      socket.onerror = () => {
        socket?.close();
      };

      socket.onclose = () => {
        clearSocketTimers();
        socket = null;
        if (!disposed) {
          wsFailures += 1;
          startPolling();
          if (wsOpenedOnce || wsFailures < 2) {
            scheduleReconnect();
          }
        }
      };
    };

    const scheduleReconnect = () => {
      if (disposed || reconnectTimer !== null) return;
      const delay = backoffMs;
      backoffMs = Math.min(backoffMs * 2, 10000);
      reconnectTimer = window.setTimeout(() => {
        reconnectTimer = null;
        connectSocket();
      }, delay);
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'hidden') return;
      void refreshProducts();
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'sync:request' }));
      } else if (!socket && (wsOpenedOnce || wsFailures < 2)) {
        backoffMs = 1000;
        clearSocketTimers();
        connectSocket();
      }
    };

    connectSocket();
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('online', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      disposed = true;
      clearSocketTimers();
      stopPolling();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('online', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if (socket) {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onerror = null;
        socket.onclose = null;
        socket.close();
      }
    };
  }, []);

  // Warm cache for modal & reviews images right after initial paint so they open instantly
  useEffect(() => {
    const preload = () => {
      SECONDARY_ASSETS.forEach((src) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
      });
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(preload, { timeout: 1200 });
      return () => win.cancelIdleCallback?.(idleId);
    }

    const timerId = window.setTimeout(preload, 200);
    return () => window.clearTimeout(timerId);
  }, []);

  const totalCartCount = cartItems.reduce((sum, entry) => sum + entry.quantity, 0);
  const cartQuantities = cartItems.reduce<Record<number, number>>((acc, entry) => {
    acc[entry.item.id] = entry.quantity;
    return acc;
  }, {});
  const favoriteItems = products.filter((item) => favoriteIds.includes(item.id));

  const visibleProducts = products.filter((item) => {
    if (showOnlyFavorites && !favoriteIds.includes(item.id)) return false;
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) return true;
    const searchableText = `${item.name} ${item.price} ₴${item.price} ${item.price} грн`.toLowerCase();
    const tokens = trimmed.split(/\s+/).filter(Boolean);
    return tokens.every((token) => searchableText.includes(token));
  });

  const trackCartInterest = (productId: number) => {
    void fetch(`/api/products/${productId}/cart-track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: visitorSessionRef.current }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { cartUserCount?: number } | null) => {
        if (data && typeof data.cartUserCount === 'number') {
          setProducts((prev) =>
            prev.map((p) =>
              p.id === productId ? { ...p, cartUserCount: data.cartUserCount } : p
            )
          );
        }
      })
      .catch(() => {});
  };

  const addItemToCart = (item: CatalogSlot): boolean => {
    if (item.stock <= 0) return false;
    const existingQty = cartQuantities[item.id] ?? 0;
    if (existingQty >= item.stock) return false;

    setCartItems((prev) => {
      const existing = prev.find((entry) => entry.item.id === item.id);
      if (existing) {
        if (existing.quantity >= item.stock) return prev;
        return prev.map((entry) =>
          entry.item.id === item.id
            ? { ...entry, quantity: Math.min(item.stock, entry.quantity + 1) }
            : entry
        );
      }
      return [...prev, { item, quantity: 1 }];
    });

    trackCartInterest(item.id);
    return true;
  };

  const handleAddToCart = (item: CatalogSlot) => {
    const added = addItemToCart(item);
    if (!added) return;
    setIsFavoriteNoticeOpen(false);
    setIsCartNoticeOpen(true);
  };

  const handleToggleFavorite = (item: CatalogSlot) => {
    const exists = favoriteIds.includes(item.id);
    if (exists) {
      setFavoriteIds((prev) => prev.filter((id) => id !== item.id));
    } else {
      setFavoriteIds((prev) => [...prev, item.id]);
      setIsCartNoticeOpen(false);
      setIsFavoriteNoticeOpen(true);
    }
  };

  const handleUpdateQuantity = (id: number, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((entry) => {
          if (entry.item.id !== id) return entry;
          const maxStock = Math.max(0, entry.item.stock);
          const nextQty = Math.min(maxStock, entry.quantity + delta);
          return { ...entry, quantity: nextQty };
        })
        .filter((entry) => entry.quantity > 0)
    );
  };

  const handleRemoveCartItem = (id: number) => {
    setCartItems((prev) => prev.filter((entry) => entry.item.id !== id));
  };

  const handleOpenCart = () => {
    setIsCartNoticeOpen(false);
    setIsFavoriteNoticeOpen(false);
    setIsFavoritesOpen(false);
    setIsCartOpen(true);
  };

  const handleOpenFavorites = () => {
    setIsCartNoticeOpen(false);
    setIsFavoriteNoticeOpen(false);
    setIsCartOpen(false);
    setIsFavoritesOpen(true);
  };

  const handleStartCheckout = () => {
    setCheckoutOrderItems(cartItems);
    setIsCartOpen(false);
    setCartItems([]);
    setIsCheckoutOpen(true);
  };

  const handleOpenAdmin = () => {
    setIsCartNoticeOpen(false);
    setIsFavoriteNoticeOpen(false);
    setIsCartOpen(false);
    setIsFavoritesOpen(false);
    if (adminToken) {
      void refreshProducts();
      setIsAdminPanelOpen(true);
    } else {
      setIsAdminAuthOpen(true);
    }
  };

  const handleAdminAuthSuccess = (token: string) => {
    setAdminToken(token);
    setIsAdminAuthOpen(false);
    void refreshProducts();
    setIsAdminPanelOpen(true);
  };

  const handleAdminLogout = () => {
    const token = adminToken;
    setAdminToken(null);
    setIsAdminPanelOpen(false);
    if (token) {
      void fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
  };

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden flex flex-col">
      <PastelSkyBackground />

      {showIntroSplash && <IntroLogoSplash onFinish={() => setShowIntroSplash(false)} />}

      <Suspense fallback={null}>
        {isCartNoticeOpen && (
          <CartNotificationModal
            isOpen={isCartNoticeOpen}
            onClose={() => setIsCartNoticeOpen(false)}
            onGoToCart={handleOpenCart}
          />
        )}
        {isFavoriteNoticeOpen && (
          <FavoriteNotificationModal
            isOpen={isFavoriteNoticeOpen}
            onClose={() => setIsFavoriteNoticeOpen(false)}
          />
        )}
        {isCartOpen && (
          <CartModal
            isOpen={isCartOpen}
            items={cartItems}
            onClose={() => setIsCartOpen(false)}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveCartItem}
            onClearCart={() => setCartItems([])}
            onCheckout={handleStartCheckout}
          />
        )}
        {isFavoritesOpen && (
          <FavoritesModal
            isOpen={isFavoritesOpen}
            items={favoriteItems}
            cartQuantities={cartQuantities}
            onClose={() => setIsFavoritesOpen(false)}
            onAddToCart={(item) => {
              if (!addItemToCart(item)) return;
              setIsFavoritesOpen(false);
              setIsCartNoticeOpen(true);
            }}
            onRemoveFavorite={(id) =>
              setFavoriteIds((prev) => prev.filter((favId) => favId !== id))
            }
          />
        )}
        {isCheckoutOpen && (
          <OrderCheckoutOverlay
            isOpen={isCheckoutOpen}
            orderItems={checkoutOrderItems}
            onClose={() => setIsCheckoutOpen(false)}
          />
        )}
        {isAdminAuthOpen && (
          <AdminAuthModal
            isOpen={isAdminAuthOpen}
            onClose={() => setIsAdminAuthOpen(false)}
            onSuccess={handleAdminAuthSuccess}
          />
        )}
        {isAdminPanelOpen && adminToken && (
          <AdminPanelModal
            isOpen={isAdminPanelOpen}
            adminToken={adminToken}
            products={products}
            onClose={() => setIsAdminPanelOpen(false)}
            onProductsUpdated={handleProductsUpdated}
            onRefreshProducts={refreshProducts}
            onLogout={handleAdminLogout}
            onSessionExpired={() => {
              setAdminToken(null);
              setIsAdminPanelOpen(false);
              setIsAdminAuthOpen(true);
            }}
          />
        )}
      </Suspense>

      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-3 min-[390px]:px-5 sm:px-7 lg:px-8 pt-3.5 sm:pt-5 lg:pt-6 pb-8 sm:pb-12 flex-1 flex flex-col">
        {/* Mobile & Tablet Top Bar (< lg) */}
        <header className="relative z-20 flex lg:hidden items-center justify-between gap-1.5 sm:gap-2 w-full">
          <AdminLoginButton isAdmin={Boolean(adminToken)} onClick={handleOpenAdmin} />
          <ActionButtons
            cartCount={totalCartCount}
            favoriteCount={favoriteIds.length}
            onOpenCart={handleOpenCart}
            onOpenFavorites={handleOpenFavorites}
          />
        </header>

        {/* Main layout: Mobile/Tablet vertical composition, Desktop 2-column composition */}
        <main className="flex-1 flex flex-col lg:flex-row lg:items-start gap-2.5 sm:gap-4 lg:gap-7 xl:gap-10">
          {/* Left column on Desktop / Top hero emblem on Mobile */}
          <section
            aria-label="Adopt Me"
            className="w-full lg:w-[300px] xl:w-[390px] shrink-0 flex flex-col items-center lg:items-start"
          >
            {/* Desktop top-left Admin button */}
            <div className="hidden lg:flex w-full justify-start mb-8 xl:mb-10">
              <AdminLoginButton isAdmin={Boolean(adminToken)} onClick={handleOpenAdmin} />
            </div>

            <div className="w-full flex justify-center -mt-1 min-[390px]:-mt-2 sm:mt-0 lg:mt-2">
              <AdoptMeFloatingLogo
                priority="high"
                showGroundShadow={false}
                imgClassName="w-[220px] min-[390px]:w-[250px] sm:w-[295px] md:w-[325px] lg:w-full max-w-[385px]"
              />
            </div>
          </section>

          {/* Right column on Desktop / Content stack on Mobile */}
          <section
            aria-label={activeTab === 'home' ? 'Каталог товаров' : 'Отзывы'}
            className="flex-1 min-w-0 w-full flex flex-col gap-3 sm:gap-4 lg:gap-5"
          >
            {/* Desktop top bar aligned with catalog column: Tabs left, Cart & Favorites right */}
            <header className="hidden lg:flex items-center justify-between gap-4 w-full">
              <CategoryTabs activeTab={activeTab} onTabChange={setActiveTab} />
              <ActionButtons
                cartCount={totalCartCount}
                favoriteCount={favoriteIds.length}
                onOpenCart={handleOpenCart}
                onOpenFavorites={handleOpenFavorites}
              />
            </header>

            {/* Mobile & tablet tab switcher */}
            <div className="relative z-20 flex justify-center lg:hidden -mt-4 sm:-mt-5">
              <CategoryTabs activeTab={activeTab} onTabChange={setActiveTab} />
            </div>

            {activeTab === 'home' ? (
              <>
                <SearchBar
                  query={searchQuery}
                  onQueryChange={setSearchQuery}
                  showOnlyFavorites={showOnlyFavorites}
                  onToggleFavoritesFilter={() => setShowOnlyFavorites((prev) => !prev)}
                  onSearchSubmit={() => setActiveTab('home')}
                />

                {isProductsLoading && products.length === 0 ? (
                  <div className="grid grid-cols-1 min-[350px]:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 lg:gap-5 xl:gap-6">
                    {Array.from({ length: 6 }).map((_, index) => (
                      <div
                        key={index}
                        className="frosted-card rounded-[22px] sm:rounded-[24px] lg:rounded-[26px] p-2.5 sm:p-3.5 lg:p-4 h-[230px] sm:h-[260px] animate-pulse"
                      />
                    ))}
                  </div>
                ) : productsError && products.length === 0 ? (
                  <div className="frosted-card rounded-[24px] p-8 flex flex-col items-center text-center gap-3">
                    <p className="text-[15px] sm:text-[17px] font-extrabold text-[#d457a1]">
                      {productsError}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setIsProductsLoading(true);
                        void refreshProducts();
                      }}
                      className="pink-gloss-btn h-10 px-6 rounded-full text-white font-bold text-[14px] cursor-pointer"
                    >
                      <span className="relative z-10">Повторить</span>
                    </button>
                  </div>
                ) : visibleProducts.length > 0 ? (
                  <div className="grid grid-cols-1 min-[350px]:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 lg:gap-5 xl:gap-6">
                    {visibleProducts.map((item) => (
                      <ProductCard
                        key={item.id}
                        item={item}
                        isFavorite={favoriteIds.includes(item.id)}
                        isCelebrating={false}
                        cartQuantity={cartQuantities[item.id] ?? 0}
                        onAddToCart={handleAddToCart}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="frosted-card rounded-[24px] p-8 flex flex-col items-center text-center gap-3">
                    <p className="text-[16px] sm:text-[18px] font-extrabold text-[#d457a1]">
                      {showOnlyFavorites
                        ? 'В избранном пока нет товаров'
                        : products.length === 0
                          ? 'В каталоге пока нет товаров'
                          : 'По вашему запросу ничего не найдено'}
                    </p>
                    {(searchQuery.trim().length > 0 || showOnlyFavorites) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setShowOnlyFavorites(false);
                        }}
                        className="pink-gloss-btn h-10 px-6 rounded-full text-white font-bold text-[14px] cursor-pointer"
                      >
                        <span className="relative z-10">Показать все товары</span>
                      </button>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="w-full flex items-center justify-center py-2 sm:py-4 lg:py-6">
                <Suspense fallback={null}>
                  <ReviewsBlock />
                </Suspense>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
