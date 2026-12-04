import { useRef } from 'react';
import { Heart, Search, X } from 'lucide-react';

interface SearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  showOnlyFavorites: boolean;
  onToggleFavoritesFilter: () => void;
  onSearchSubmit?: () => void;
}

export function SearchBar({
  query,
  onQueryChange,
  showOnlyFavorites,
  onToggleFavoritesFilter,
  onSearchSubmit,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!query.trim()) {
      inputRef.current?.focus();
    } else {
      inputRef.current?.blur();
    }
    onSearchSubmit?.();
  };

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className="frosted-pill rounded-full w-full h-11 sm:h-12 lg:h-[54px] px-2 sm:px-3.5 flex items-center gap-1.5 sm:gap-2"
    >
      <button
        type="submit"
        aria-label="Найти товары"
        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#e472b5] hover:text-[#c44e94] hover:bg-white/55 shrink-0 cursor-pointer transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e257a6]"
      >
        <Search className="w-4 h-4 sm:w-5 sm:h-5" />
      </button>

      <input
        ref={inputRef}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Поиск товаров..."
        aria-label="Поиск товаров"
        className="flex-1 min-w-0 bg-transparent text-[13.5px] sm:text-[15px] lg:text-[16px] font-semibold text-[#d35ca1] placeholder:text-[#e391c2] focus:outline-none"
      />

      {query.length > 0 && (
        <button
          type="button"
          onClick={() => {
            onQueryChange('');
            inputRef.current?.focus();
          }}
          aria-label="Очистить поиск"
          className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#e472b5] hover:text-[#c44e94] hover:bg-white/55 shrink-0 cursor-pointer transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e257a6]"
        >
          <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={2.75} />
        </button>
      )}

      <button
        type="button"
        onClick={onToggleFavoritesFilter}
        aria-pressed={showOnlyFavorites}
        aria-label={showOnlyFavorites ? 'Показать все товары' : 'Показать только избранное'}
        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#e472b5] hover:text-[#c44e94] hover:bg-white/55 shrink-0 cursor-pointer transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e257a6]"
      >
        <Heart
          className={`w-4 h-4 sm:w-[19px] sm:h-[19px] transition-transform duration-150 ${
            showOnlyFavorites ? 'fill-[#ee56ad] text-[#ee56ad] scale-110' : ''
          }`}
        />
      </button>
    </form>
  );
}
