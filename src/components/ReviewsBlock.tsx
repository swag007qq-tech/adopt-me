import { ChevronRight } from 'lucide-react';

function GlossyHeart({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 48 44" aria-hidden="true" className={className} fill="none">
      <defs>
        <linearGradient id="glossHeartGrad" x1="12" y1="4" x2="36" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffc1ea" />
          <stop offset="55%" stopColor="#ff8fd5" />
          <stop offset="100%" stopColor="#f06ec0" />
        </linearGradient>
      </defs>
      <path
        d="M24 41C24 41 4 28.5 4 14.8C4 8.2 9.2 3 15.6 3C19.4 3 22.7 4.9 24 7.7C25.3 4.9 28.6 3 32.4 3C38.8 3 44 8.2 44 14.8C44 28.5 24 41 24 41Z"
        fill="url(#glossHeartGrad)"
        stroke="#ffddf3"
        strokeWidth="1.5"
      />
      <ellipse cx="14.5" cy="12" rx="4.5" ry="2.6" transform="rotate(-30 14.5 12)" fill="white" fillOpacity="0.65" />
    </svg>
  );
}

function PastelClipboard({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 180 210" aria-hidden="true" className={className} fill="none">
      <defs>
        <linearGradient id="boardOuter" x1="20" y1="30" x2="160" y2="195" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffe1f6" />
          <stop offset="100%" stopColor="#f5c0ea" />
        </linearGradient>
        <linearGradient id="boardPaper" x1="35" y1="45" x2="145" y2="185" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#f3e8fc" />
        </linearGradient>
        <linearGradient id="clipGrad" x1="55" y1="10" x2="125" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#dfc0f7" />
          <stop offset="100%" stopColor="#b98ee4" />
        </linearGradient>
      </defs>

      {/* Outer pastel board */}
      <rect
        x="18"
        y="34"
        width="144"
        height="164"
        rx="24"
        fill="url(#boardOuter)"
        stroke="#fff3fc"
        strokeWidth="2.5"
      />

      {/* Paper sheet */}
      <rect
        x="30"
        y="46"
        width="120"
        height="140"
        rx="16"
        fill="url(#boardPaper)"
        stroke="#ebd7f8"
        strokeWidth="1.5"
      />

      {/* Top clip */}
      <circle cx="90" cy="22" r="10" fill="#cbb0ed" stroke="#f4e6ff" strokeWidth="2" />
      <circle cx="90" cy="22" r="4" fill="#ffdaf5" />
      <rect
        x="56"
        y="24"
        width="68"
        height="26"
        rx="11"
        fill="url(#clipGrad)"
        stroke="#f3e6ff"
        strokeWidth="2"
      />

      {/* 3 checkmarks + lines */}
      <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M46 78L53 85L66 71" stroke="#e5a2ea" strokeWidth="6.5" />
        <rect x="78" y="75" width="52" height="7" rx="3.5" fill="#d9c6f0" />

        <path d="M46 112L53 119L66 105" stroke="#e5a2ea" strokeWidth="6.5" />
        <rect x="78" y="109" width="52" height="7" rx="3.5" fill="#d9c6f0" />

        <path d="M46 146L53 153L66 139" stroke="#e5a2ea" strokeWidth="6.5" />
        <rect x="78" y="143" width="44" height="7" rx="3.5" fill="#d9c6f0" />
        <rect x="78" y="158" width="28" height="6" rx="3" fill="#e5d5f6" />
      </g>
    </svg>
  );
}

function BurstRays({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 44 48" aria-hidden="true" className={className} fill="none">
      <rect x="10" y="4" width="18" height="6.5" rx="3.25" transform="rotate(30 10 4)" fill="#f8a7df" />
      <rect x="4" y="21" width="20" height="6.5" rx="3.25" transform="rotate(6 4 21)" fill="#f8a7df" />
      <rect x="8" y="38" width="18" height="6.5" rx="3.25" transform="rotate(-22 8 38)" fill="#f8a7df" />
    </svg>
  );
}

export function ReviewsBlock() {
  return (
    <div className="w-full max-w-[490px] sm:max-w-[540px] mx-auto pt-24 min-[390px]:pt-28 sm:pt-36 pb-4 px-1">
      <div className="relative w-full">
        {/* Top peeking 3D clipboard + burst rays + puppy */}
        <div className="pointer-events-none select-none absolute -top-[92px] min-[390px]:-top-[106px] sm:-top-[132px] inset-x-0 flex items-end justify-between px-3 sm:px-6 z-20">
          {/* Tilted 3D clipboard on the left */}
          <div className="relative -rotate-[14deg] translate-y-4 sm:translate-y-5 -ml-1 sm:ml-1">
            <PastelClipboard className="w-[104px] min-[390px]:w-[118px] sm:w-[144px] h-auto drop-shadow-[0_10px_18px_rgba(216,134,204,0.3)]" />
            <BurstRays className="w-7 sm:w-9 h-auto absolute -top-2 -right-5 rotate-[135deg]" />
          </div>

          {/* Peeking 3D puppy on the right */}
          <div className="relative mr-1 sm:mr-3 translate-y-3 min-[390px]:translate-y-3.5 sm:translate-y-4">
            <img
              src="/assets/reviews-puppy.webp"
              alt="Щенок Adopt Me"
              width={347}
              height={299}
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-[164px] min-[390px]:w-[186px] sm:w-[228px] h-auto object-contain drop-shadow-[0_10px_18px_rgba(212,126,192,0.28)]"
            />
            <GlossyHeart className="w-7 h-7 sm:w-9 sm:h-9 absolute bottom-8 sm:bottom-11 -right-3 sm:-right-4 rotate-[10deg] drop-shadow-[0_4px_10px_rgba(240,110,192,0.38)]" />
          </div>
        </div>

        {/* Scalloped Fluffy Cloud Card */}
        <div className="relative z-10 w-full px-6 min-[390px]:px-8 sm:px-12 pt-11 min-[390px]:pt-12 sm:pt-14 pb-9 min-[390px]:pb-10 sm:pb-12 flex flex-col items-center text-center">
          {/* Vector scalloped cloud shape */}
          <svg
            viewBox="0 0 500 360"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_18px_36px_rgba(214,124,198,0.34)]"
          >
            <defs>
              <linearGradient id="cloudCardGrad" x1="250" y1="0" x2="250" y2="360" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fffbff" />
                <stop offset="65%" stopColor="#fff2fd" />
                <stop offset="100%" stopColor="#fde3f9" />
              </linearGradient>
            </defs>
            <path
              d="
                M 78 50
                C 100 18, 154 16, 180 42
                C 208 14, 274 14, 304 40
                C 334 14, 398 18, 424 52
                C 464 56, 486 96, 472 132
                C 498 162, 496 214, 468 242
                C 482 280, 456 318, 416 316
                C 390 346, 330 348, 298 324
                C 266 350, 206 348, 178 322
                C 146 348, 86 344, 66 312
                C 26 314, 8 276, 26 240
                C 0 212, 2 160, 30 132
                C 12 96, 36 52, 78 50
                Z
              "
              fill="url(#cloudCardGrad)"
              stroke="#ffffff"
              strokeWidth="4"
            />
          </svg>

          {/* Tiny decorative sparkle & right glossy heart on cloud edge */}
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="absolute top-10 left-8 sm:top-12 sm:left-11 w-4 h-4 sm:w-5 sm:h-5 pointer-events-none"
            fill="none"
          >
            <path
              d="M12 1C12.9 7.8 16.2 11.1 23 12C16.2 12.9 12.9 16.2 12 23C11.1 16.2 7.8 12.9 1 12C7.8 11.1 11.1 7.8 12 1Z"
              fill="#edd5ff"
              stroke="#d5a6f8"
              strokeWidth="1.2"
            />
          </svg>
          <GlossyHeart className="w-7 h-7 sm:w-9 sm:h-9 absolute top-7 right-3 min-[390px]:right-4 sm:top-8 sm:right-5 -rotate-[12deg] pointer-events-none drop-shadow-[0_4px_10px_rgba(240,110,192,0.38)]" />

          {/* Text content */}
          <div className="relative z-10 flex flex-col items-center">
            <h2 className="text-[24px] min-[390px]:text-[28px] sm:text-[34px] font-black leading-[1.12] tracking-tight text-[#ff86cc] drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
              пруфы выдачи
            </h2>
            <p className="mt-2 sm:mt-2.5 text-[15px] min-[390px]:text-[17px] sm:text-[21px] font-extrabold leading-[1.28] text-[#a35394]">
              и отзывы от клиентов
            </p>
            <p className="text-[15px] min-[390px]:text-[17px] sm:text-[21px] font-extrabold leading-[1.28] text-[#a35394]">
              можно посмотреть тут -
            </p>

            {/* Glossy "ТЫК >" CTA button with left pink burst lines */}
            <div className="relative mt-5 sm:mt-6 flex items-center justify-center">
              <BurstRays className="w-8 sm:w-10 h-auto absolute -left-9 sm:-left-11 top-1/2 -translate-y-1/2 pointer-events-none" />

              <a
                href="https://t.me/+sAn_QtTQgsw2Yzgy"
                target="_blank"
                rel="noopener noreferrer"
                className="pink-gloss-btn h-12 min-[390px]:h-[54px] sm:h-[62px] px-9 min-[390px]:px-11 sm:px-14 rounded-full flex items-center justify-center gap-2 sm:gap-3 text-white font-black text-[20px] min-[390px]:text-[22px] sm:text-[26px] tracking-wide cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e257a6]"
              >
                <span className="relative z-10 drop-shadow-[0_1px_2px_rgba(204,70,152,0.3)]">
                  ТЫК
                </span>
                <ChevronRight
                  strokeWidth={3.4}
                  className="relative z-10 w-6 h-6 sm:w-7 sm:h-7 shrink-0 drop-shadow-[0_1px_2px_rgba(204,70,152,0.3)]"
                />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
