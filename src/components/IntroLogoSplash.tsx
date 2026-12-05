import { useEffect, useRef, useState } from 'react';
import { AdoptMeFloatingLogo } from './AdoptMeFloatingLogo';

interface IntroLogoSplashProps {
  onFinish: () => void;
}

export function IntroLogoSplash({ onFinish }: IntroLogoSplashProps) {
  const [isLeaving, setIsLeaving] = useState(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      onFinishRef.current();
    };

    const fadeTimer = window.setTimeout(() => {
      setIsLeaving(true);
    }, 1850);

    const doneTimer = window.setTimeout(finishOnce, 2350);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        setIsLeaving(true);
        window.setTimeout(finishOnce, 320);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSkip = () => {
    if (isLeaving) return;
    setIsLeaving(true);
    window.setTimeout(() => {
      onFinishRef.current();
    }, 320);
  };

  return (
    <div
      role="presentation"
      onClick={handleSkip}
      className={`fixed inset-0 z-[70] flex items-center justify-center p-6 overflow-hidden cursor-pointer select-none bg-[radial-gradient(circle_at_50%_44%,#fff0f9_0%,#ffd9f0_36%,#fcbce4_72%,#f79fd7_100%)] transition-all duration-500 ease-out ${
        isLeaving ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Soft luminous halo behind the floating logo */}
      <div
        aria-hidden="true"
        className="absolute w-[340px] h-[340px] sm:w-[480px] sm:h-[480px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.72)_0%,rgba(255,222,244,0.34)_48%,transparent_76%)] blur-xl pointer-events-none"
      />

      {/* Soft dreamy pink-tinted cloud puffs framing the entrance */}
      <div
        aria-hidden="true"
        className="absolute -bottom-12 -left-16 w-[280px] h-[140px] sm:w-[440px] sm:h-[200px] rounded-full bg-white/45 blur-2xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-10 -right-14 w-[280px] h-[150px] sm:w-[460px] sm:h-[210px] rounded-full bg-white/40 blur-2xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -top-12 left-[10%] w-[260px] h-[120px] sm:w-[380px] sm:h-[160px] rounded-full bg-white/35 blur-2xl pointer-events-none"
      />

      {/* Centered floating 3D Adopt Me logo */}
      <div className="animate-splash-enter relative z-10 flex flex-col items-center justify-center">
        <AdoptMeFloatingLogo
          priority="high"
          showGroundShadow
          className="px-3 sm:px-5 py-2"
          imgClassName="w-[260px] min-[390px]:w-[295px] sm:w-[360px] md:w-[410px]"
        />
      </div>
    </div>
  );
}
