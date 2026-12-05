import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Crown,
  ImagePlus,
  LogOut,
  Plus,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  RARITY_BADGES,
  RARITY_ORDER,
  type CatalogSlot,
  type RarityCode,
} from '../data/products';

interface AdminPanelModalProps {
  isOpen: boolean;
  adminToken: string;
  products: CatalogSlot[];
  onClose: () => void;
  onProductsUpdated: (products: CatalogSlot[]) => void;
  onRefreshProducts?: () => Promise<void>;
  onLogout: () => void;
  onSessionExpired: () => void;
}

interface DraftValues {
  name: string;
  price: string;
  stock: string;
  rarities: RarityCode[];
  imageUrl?: string;
}

function readImageAsCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
      reject(new Error('Выберите изображение PNG, JPG, WEBP или GIF'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Повреждённое изображение'));
      img.onload = () => {
        const maxSide = 560;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Не удалось обработать фото'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const webpUrl = canvas.toDataURL('image/webp', 0.85);
        if (webpUrl.startsWith('data:image/webp')) {
          resolve(webpUrl);
        } else {
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function toggleRarityCode(current: RarityCode[], code: RarityCode): RarityCode[] {
  const exists = current.includes(code);
  const next = exists ? current.filter((c) => c !== code) : [...current, code];
  return RARITY_ORDER.filter((ordered) => next.includes(ordered));
}

export function AdminPanelModal({
  isOpen,
  adminToken,
  products,
  onClose,
  onProductsUpdated,
  onRefreshProducts,
  onLogout,
  onSessionExpired,
}: AdminPanelModalProps) {
  const [drafts, setDrafts] = useState<Record<number, DraftValues>>({});
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newStock, setNewStock] = useState('');
  const [newRarities, setNewRarities] = useState<RarityCode[]>([]);
  const [newImageUrl, setNewImageUrl] = useState<string | undefined>(undefined);
  const [busyId, setBusyId] = useState<number | 'new' | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const prevProductsRef = useRef<CatalogSlot[]>([]);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      prevProductsRef.current = [];
      return;
    }

    const justOpened = !wasOpenRef.current;
    const prevSnapshot = prevProductsRef.current;
    wasOpenRef.current = true;
    prevProductsRef.current = products;

    setDrafts((prevDrafts) => {
      const nextDrafts: Record<number, DraftValues> = {};
      products.forEach((item) => {
        const existingDraft = prevDrafts[item.id];
        const prevItem = prevSnapshot.find((p) => p.id === item.id);
        const isUnmodified =
          !justOpened &&
          existingDraft &&
          prevItem &&
          existingDraft.name === prevItem.name &&
          existingDraft.price === String(prevItem.price) &&
          existingDraft.stock === String(prevItem.stock) &&
          existingDraft.imageUrl === prevItem.imageUrl &&
          JSON.stringify(existingDraft.rarities) === JSON.stringify(prevItem.rarities ?? []);

        if (justOpened || !existingDraft || isUnmodified) {
          nextDrafts[item.id] = {
            name: item.name,
            price: String(item.price),
            stock: String(item.stock),
            rarities: item.rarities ? [...item.rarities] : [],
            imageUrl: item.imageUrl,
          };
        } else {
          nextDrafts[item.id] = existingDraft;
        }
      });
      return nextDrafts;
    });

    if (justOpened) {
      setErrorMessage('');
    }
  }, [isOpen, products]);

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

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken}`,
  };

  const handleUploadNewPhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readImageAsCompressedDataUrl(file);
      setNewImageUrl(dataUrl);
      setErrorMessage('');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Ошибка загрузки фото');
    }
  };

  const handleUploadDraftPhoto = async (
    id: number,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readImageAsCompressedDataUrl(file);
      setDrafts((prev) => {
        const current = prev[id];
        if (!current) return prev;
        return { ...prev, [id]: { ...current, imageUrl: dataUrl } };
      });
      setErrorMessage('');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Ошибка загрузки фото');
    }
  };

  const handleSaveItem = async (id: number) => {
    const draft = drafts[id];
    if (!draft) return;
    const name = draft.name.trim();
    const price = Number(draft.price);
    const stockTrimmed = draft.stock.trim();
    const stock = stockTrimmed === '' ? NaN : Number(stockTrimmed);

    if (!name || !Number.isInteger(price) || price < 1) {
      setErrorMessage('Введите корректное название и целую цену больше 0');
      return;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      setErrorMessage('Обязательно укажите количество штук в наличии (0 или больше)');
      return;
    }

    setBusyId(id);
    setErrorMessage('');
    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          name,
          price,
          stock,
          rarities: draft.rarities,
          imageUrl: draft.imageUrl ?? '',
        }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        products?: CatalogSlot[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.products)) {
        if (res.status === 404 && onRefreshProducts) {
          void onRefreshProducts();
        }
        setErrorMessage(data.error || `Не удалось обновить товар (${res.status})`);
        return;
      }
      onProductsUpdated(data.products);
      setSavedId(id);
      window.setTimeout(() => setSavedId((curr) => (curr === id ? null : curr)), 1400);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Ошибка соединения с сервером');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteItem = async (id: number) => {
    setBusyId(id);
    setErrorMessage('');
    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        products?: CatalogSlot[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.products)) {
        if (res.status === 404 && onRefreshProducts) {
          void onRefreshProducts();
        }
        setErrorMessage(data.error || `Не удалось удалить товар (${res.status})`);
        return;
      }
      onProductsUpdated(data.products);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Ошибка соединения с сервером');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddItem = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = newName.trim();
    const price = Number(newPrice);
    const stockTrimmed = newStock.trim();
    const stock = stockTrimmed === '' ? NaN : Number(stockTrimmed);

    if (!name || !Number.isInteger(price) || price < 1) {
      setErrorMessage('Введите название и целую цену нового товара');
      return;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      setErrorMessage('Обязательно укажите сколько штук в наличии у нового товара');
      return;
    }

    setBusyId('new');
    setErrorMessage('');
    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          name,
          price,
          stock,
          rarities: newRarities,
          imageUrl: newImageUrl ?? '',
        }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        products?: CatalogSlot[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.products)) {
        setErrorMessage(data.error || `Не удалось добавить товар (${res.status})`);
        return;
      }
      onProductsUpdated(data.products);
      setNewName('');
      setNewPrice('');
      setNewStock('');
      setNewRarities([]);
      setNewImageUrl(undefined);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Ошибка соединения с сервером');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-panel-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#f3b8e8]/45 backdrop-blur-md"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="animate-cart-modal frosted-card relative w-full max-w-[600px] sm:max-w-[680px] max-h-[90dvh] rounded-[28px] sm:rounded-[34px] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-3 border-b border-white/75 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full admin-pink-glass flex items-center justify-center shrink-0 relative">
              <Shield className="w-5 h-5 text-[#df58a7]" strokeWidth={2} />
              <Crown className="w-2.5 h-2.5 text-[#df58a7] fill-[#df58a7] absolute" />
            </span>
            <div className="min-w-0">
              <h2
                id="admin-panel-title"
                className="text-[17px] sm:text-[21px] font-black text-[#e657ac] leading-tight truncate"
              >
                Панель администратора
              </h2>
              <p className="text-[11.5px] sm:text-[13px] font-bold text-[#c671a5]">
                Управление товарами ({products.length})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onLogout}
              className="frosted-pill h-9 px-3 rounded-full flex items-center gap-1.5 text-[12px] sm:text-[13px] font-bold text-[#cf559c] hover:text-[#a83879] cursor-pointer transition-transform active:scale-95"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Выйти</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть панель администратора"
              className="w-9 h-9 rounded-full bg-white/95 border border-[#f5c7e6] shadow-[0_6px_16px_-3px_rgba(218,118,192,0.34)] flex items-center justify-center text-[#ee62b6] hover:text-[#d4449a] cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95"
            >
              <X className="w-5 h-5" strokeWidth={3} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto min-h-0 px-3.5 sm:px-6 py-4 flex flex-col gap-3.5">
          {errorMessage && (
            <p
              role="alert"
              className="text-center text-[12.5px] sm:text-[13px] font-extrabold text-[#d93d8a] bg-white/85 border border-[#f8bddc] rounded-2xl px-3 py-2"
            >
              {errorMessage}
            </p>
          )}

          {/* Add new product form */}
          <form
            onSubmit={handleAddItem}
            className="rounded-[22px] bg-white/80 border border-white/95 p-3 sm:p-3.5 flex flex-col gap-2.5 shadow-[0_6px_16px_-6px_rgba(220,124,192,0.24)]"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Photo uploader */}
              <div className="relative w-14 h-14 rounded-[14px] bg-gradient-to-b from-[#faedfc] to-[#f1dbf6] border border-[#f3cde6] shrink-0 overflow-hidden flex items-center justify-center">
                {newImageUrl ? (
                  <>
                    <img
                      src={newImageUrl}
                      alt="Предпросмотр"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setNewImageUrl(undefined)}
                      aria-label="Убрать фото"
                      className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-white/90 text-[#df4f9f] flex items-center justify-center cursor-pointer shadow"
                    >
                      <X className="w-3 h-3" strokeWidth={3} />
                    </button>
                  </>
                ) : (
                  <label className="w-full h-full flex flex-col items-center justify-center text-[#d864a8] hover:text-[#b43c82] cursor-pointer">
                    <ImagePlus className="w-5 h-5" />
                    <span className="text-[9px] font-extrabold mt-0.5">Фото</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleUploadNewPhoto}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              <div className="flex-1 min-w-[180px] flex flex-col gap-2">
                <input
                  type="text"
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  placeholder="Название нового товара *"
                  maxLength={80}
                  required
                  className="w-full h-9 px-3 rounded-full bg-white/95 border border-[#f2cde6] text-[13px] sm:text-[14px] font-bold text-[#b84c8f] placeholder:text-[#df94c1] focus:outline-none focus:border-[#e669b5]"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={newPrice}
                    onChange={(event) => setNewPrice(event.target.value)}
                    placeholder="Цена ₴ *"
                    required
                    className="w-24 h-8 px-3 rounded-full bg-white/95 border border-[#f2cde6] text-[13px] font-bold text-[#ee6ab6] placeholder:text-[#df94c1] focus:outline-none focus:border-[#e669b5]"
                  />
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={newStock}
                    onChange={(event) => setNewStock(event.target.value)}
                    placeholder="Штук *"
                    required
                    className="w-24 h-8 px-3 rounded-full bg-white/95 border border-[#f2cde6] text-[13px] font-bold text-[#b84c8f] placeholder:text-[#df94c1] focus:outline-none focus:border-[#e669b5]"
                  />

                  {/* Optional rarity signs */}
                  <div className="flex items-center gap-1" title="Редкость (необязательно)">
                    {RARITY_ORDER.map((code) => {
                      const active = newRarities.includes(code);
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setNewRarities((prev) => toggleRarityCode(prev, code))}
                          aria-pressed={active}
                          title={`Знак ${code} (необязательно)`}
                          className={`w-7 h-7 rounded-full p-0.5 flex items-center justify-center transition-all cursor-pointer ${
                            active
                              ? 'ring-2 ring-[#ee56ad] bg-white scale-105 shadow-sm'
                              : 'opacity-40 grayscale-[35%] hover:opacity-80'
                          }`}
                        >
                          <img
                            src={RARITY_BADGES[code].src}
                            alt={RARITY_BADGES[code].label}
                            className="w-5 h-5 object-contain"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={busyId === 'new'}
                className="pink-gloss-btn h-9 px-4 rounded-full flex items-center justify-center gap-1 text-white font-bold text-[13px] whitespace-nowrap cursor-pointer active:scale-95 disabled:opacity-60 ml-auto"
              >
                <Plus className="relative z-10 w-4 h-4" />
                <span className="relative z-10">Добавить</span>
              </button>
            </div>
          </form>

          {/* Existing products panel list */}
          <ul className="flex flex-col gap-2.5">
            {products.map((item) => {
              const draft = drafts[item.id] ?? {
                name: item.name,
                price: String(item.price),
                stock: String(item.stock),
                rarities: item.rarities ?? [],
                imageUrl: item.imageUrl,
              };
              const isBusy = busyId === item.id;
              const isSaved = savedId === item.id;
              const cartCount = item.cartUserCount ?? 0;

              return (
                <li
                  key={item.id}
                  className="rounded-[22px] bg-white/80 border border-white/90 p-3 flex flex-col gap-2.5 shadow-[0_6px_16px_-6px_rgba(220,124,192,0.2)]"
                >
                  <div className="flex flex-wrap sm:flex-nowrap items-start gap-2.5">
                    {/* Photo upload / preview */}
                    <div className="relative w-14 h-14 rounded-[14px] bg-gradient-to-b from-[#faedfc] to-[#f1dbf6] border border-[#f3cde6] shrink-0 overflow-hidden flex items-center justify-center">
                      {draft.imageUrl ? (
                        <>
                          <img
                            src={draft.imageUrl}
                            alt={draft.name}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDrafts((prev) => ({
                                ...prev,
                                [item.id]: { ...draft, imageUrl: undefined },
                              }))
                            }
                            aria-label="Удалить фото товара"
                            className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-white/90 text-[#df4f9f] flex items-center justify-center cursor-pointer shadow"
                          >
                            <X className="w-3 h-3" strokeWidth={3} />
                          </button>
                        </>
                      ) : (
                        <label className="w-full h-full flex flex-col items-center justify-center text-[#d864a8] hover:text-[#b43c82] cursor-pointer">
                          <ImagePlus className="w-5 h-5" />
                          <span className="text-[9px] font-extrabold mt-0.5">Фото</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={(e) => handleUploadDraftPhoto(item.id, e)}
                            className="sr-only"
                          />
                        </label>
                      )}
                    </div>

                    {/* Name, price, stock, rarity & cart interest count */}
                    <div className="flex-1 min-w-[200px] flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={draft.name}
                          maxLength={80}
                          aria-label={`Название товара ${item.id}`}
                          onChange={(event) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [item.id]: { ...draft, name: event.target.value },
                            }))
                          }
                          className="flex-1 min-w-0 h-8 px-3 rounded-full bg-white/95 border border-[#f2cde6] text-[13px] sm:text-[14px] font-bold text-[#b84c8f] focus:outline-none focus:border-[#e669b5]"
                        />

                        {/* How many people added this product to cart */}
                        <span
                          title="Сколько людей добавили этот товар в корзину"
                          className="frosted-pill h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] sm:text-[12px] font-extrabold text-[#c84995] whitespace-nowrap shrink-0 tabular-nums"
                        >
                          <Users className="w-3.5 h-3.5 text-[#ee5eb3]" />
                          <span>В корзинах: {cartCount}</span>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#b84c8f]">
                            <span>₴</span>
                            <input
                              type="number"
                              min={1}
                              step={1}
                              value={draft.price}
                              aria-label={`Цена товара ${item.id}`}
                              onChange={(event) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [item.id]: { ...draft, price: event.target.value },
                                }))
                              }
                              className="w-20 h-8 px-2.5 rounded-full bg-white/95 border border-[#f2cde6] text-[13px] font-bold text-[#ee6ab6] tabular-nums focus:outline-none focus:border-[#e669b5]"
                            />
                          </label>

                          <label className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#b84c8f]">
                            <span>Шт.*</span>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              required
                              value={draft.stock}
                              aria-label={`В наличии товара ${item.id}`}
                              onChange={(event) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [item.id]: { ...draft, stock: event.target.value },
                                }))
                              }
                              className="w-16 h-8 px-2.5 rounded-full bg-white/95 border border-[#f2cde6] text-[13px] font-bold text-[#b84c8f] tabular-nums focus:outline-none focus:border-[#e669b5]"
                            />
                          </label>

                          {/* Optional rarity signs */}
                          <div className="flex items-center gap-1" title="Знаки редкости (необязательно)">
                            {RARITY_ORDER.map((code) => {
                              const active = draft.rarities.includes(code);
                              return (
                                <button
                                  key={code}
                                  type="button"
                                  onClick={() =>
                                    setDrafts((prev) => ({
                                      ...prev,
                                      [item.id]: {
                                        ...draft,
                                        rarities: toggleRarityCode(draft.rarities, code),
                                      },
                                    }))
                                  }
                                  aria-pressed={active}
                                  title={`Знак ${code}`}
                                  className={`w-7 h-7 rounded-full p-0.5 flex items-center justify-center transition-all cursor-pointer ${
                                    active
                                      ? 'ring-2 ring-[#ee56ad] bg-white scale-105 shadow-sm'
                                      : 'opacity-40 grayscale-[35%] hover:opacity-80'
                                  }`}
                                >
                                  <img
                                    src={RARITY_BADGES[code].src}
                                    alt={RARITY_BADGES[code].label}
                                    className="w-5 h-5 object-contain"
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 ml-auto">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSaveItem(item.id)}
                            aria-label={`Сохранить ${item.name}`}
                            className="pink-gloss-btn h-8 px-3 rounded-full flex items-center justify-center gap-1 text-white font-bold text-[12px] whitespace-nowrap cursor-pointer active:scale-95 disabled:opacity-60"
                          >
                            <Check className="relative z-10 w-3.5 h-3.5" strokeWidth={3} />
                            <span className="relative z-10">{isSaved ? 'Готово' : 'Сохранить'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteItem(item.id)}
                            aria-label={`Удалить ${item.name}`}
                            className="w-8 h-8 rounded-full flex items-center justify-center text-[#da79b2] hover:text-[#c7428f] hover:bg-pink-50 shrink-0 cursor-pointer transition-colors disabled:opacity-60"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
