import { useEffect, useRef, useState } from 'react';
import { Crown, Eye, EyeOff, KeyRound, Shield, X } from 'lucide-react';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (token: string) => void;
}

export function AdminAuthModal({ isOpen, onClose, onSuccess }: AdminAuthModalProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [isConfigured, setIsConfigured] = useState<boolean>(true);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setErrorMessage('');
      return;
    }

    let cancelled = false;
    setStatusLoading(true);
    setErrorMessage('');

    fetch('/api/admin/status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('status'))))
      .then((data: { configured?: boolean }) => {
        if (cancelled) return;
        setIsConfigured(Boolean(data.configured));
      })
      .catch(() => {
        if (cancelled) return;
        setIsConfigured(true);
      })
      .finally(() => {
        if (!cancelled) {
          setStatusLoading(false);
          window.setTimeout(() => inputRef.current?.focus(), 40);
        }
      });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelled = true;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage('');

    const trimmed = password.trim();
    if (!trimmed) {
      setErrorMessage('Введите пароль администратора');
      return;
    }

    if (!isConfigured) {
      if (trimmed.length < 4) {
        setErrorMessage('Пароль должен содержать минимум 4 символа');
        return;
      }
      if (trimmed !== confirmPassword.trim()) {
        setErrorMessage('Пароли не совпадают');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = isConfigured ? '/api/admin/login' : '/api/admin/setup';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: isConfigured ? password : trimmed }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        token?: string;
        error?: string;
      };

      if (!response.ok || typeof payload.token !== 'string') {
        if (response.status === 409) {
          setIsConfigured(true);
        }
        setErrorMessage(payload.error || 'Не удалось выполнить вход');
        return;
      }

      onSuccess(payload.token);
    } catch {
      setErrorMessage('Ошибка соединения с сервером');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-auth-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#f3b8e8]/45 backdrop-blur-md"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="animate-cart-modal relative w-full max-w-[380px] sm:max-w-[420px]"
      >
        <div className="rainbow-border-aura p-[2.5px] rounded-[30px] sm:rounded-[34px] shadow-[0_24px_60px_-10px_rgba(220,108,188,0.52)]">
          <div className="frosted-card rounded-[28px] sm:rounded-[32px] p-5 sm:p-7 flex flex-col relative">
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть окно входа"
              className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/95 border border-[#f5c7e6] shadow-[0_6px_14px_-3px_rgba(218,118,192,0.34)] flex items-center justify-center text-[#ee62b6] hover:text-[#d4449a] cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e257a6]"
            >
              <X className="w-4 h-4" strokeWidth={3} />
            </button>

            {/* Emblem */}
            <div className="mx-auto w-14 h-14 rounded-full admin-pink-glass flex items-center justify-center mb-3 relative">
              <Shield className="w-7 h-7 text-[#df58a7]" strokeWidth={2} />
              <Crown className="w-3.5 h-3.5 text-[#df58a7] fill-[#df58a7] absolute" />
            </div>

            <h2
              id="admin-auth-title"
              className="text-center text-[20px] sm:text-[23px] font-black text-[#e255a7] leading-tight"
            >
              {isConfigured ? 'Вход администратора' : 'Первичная настройка'}
            </h2>

            <p className="mt-1.5 text-center text-[12.5px] sm:text-[13.5px] font-bold text-[#a95896]">
              {isConfigured
                ? 'Введите пароль для доступа к управлению магазином'
                : 'Задайте пароль администратора для этого магазина'}
            </p>

            {statusLoading ? (
              <div className="py-8 flex justify-center">
                <div className="w-8 h-8 rounded-full border-3 border-[#f5c7e6] border-t-[#e657ac] animate-spin" />
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
                <div className="frosted-pill rounded-full h-11 sm:h-12 px-3.5 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#e472b5] shrink-0" />
                  <input
                    ref={inputRef}
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={isConfigured ? 'Пароль администратора' : 'Придумайте пароль'}
                    autoComplete={isConfigured ? 'current-password' : 'new-password'}
                    className="flex-1 min-w-0 bg-transparent text-[14px] sm:text-[15px] font-bold text-[#c2488f] placeholder:text-[#e190c0] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[#e472b5] hover:text-[#c44e94] cursor-pointer shrink-0"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {!isConfigured && (
                  <div className="frosted-pill rounded-full h-11 sm:h-12 px-3.5 flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-[#e472b5] shrink-0" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Повторите пароль"
                      autoComplete="new-password"
                      className="flex-1 min-w-0 bg-transparent text-[14px] sm:text-[15px] font-bold text-[#c2488f] placeholder:text-[#e190c0] focus:outline-none"
                    />
                  </div>
                )}

                {errorMessage && (
                  <p
                    role="alert"
                    className="text-center text-[12.5px] sm:text-[13px] font-extrabold text-[#d93d8a] bg-white/80 border border-[#f8bddc] rounded-2xl px-3 py-2"
                  >
                    {errorMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="pink-gloss-btn mt-1 h-11 sm:h-12 rounded-full text-white font-bold text-[15px] sm:text-[16px] cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className="relative z-10">
                    {submitting
                      ? 'Проверка...'
                      : isConfigured
                        ? 'Войти'
                        : 'Сохранить пароль и войти'}
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
