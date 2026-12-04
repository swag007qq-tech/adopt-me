interface SparkleStarProps {
  className: string;
  variant: 'blue' | 'yellow' | 'pink';
}

const STAR_PALETTES: Record<SparkleStarProps['variant'], { fill: string; stroke: string }> = {
  blue: { fill: '#c8ebff', stroke: '#82c8f7' },
  yellow: { fill: '#fff3be', stroke: '#f5ce6c' },
  pink: { fill: '#ffd8f3', stroke: '#eb97d5' },
};

function SparkleStar({ className, variant }: SparkleStarProps) {
  const palette = STAR_PALETTES[variant];
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className} fill="none">
      <path
        d="M16 2C17.2 10.2 21.8 14.8 30 16C21.8 17.2 17.2 21.8 16 30C14.8 21.8 10.2 17.2 2 16C10.2 14.8 14.8 10.2 16 2Z"
        fill={palette.fill}
        stroke={palette.stroke}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const TRANSPARENT_PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export function PastelSkyBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 overflow-hidden pointer-events-none select-none z-0 bg-[#fad6f7]"
    >
      {/* Responsive sky background: desktop only fetches bg-desktop.webp, mobile only fetches bg-mobile.webp */}
      <picture className="block w-full h-full">
        <source media="(min-width: 1024px)" srcSet="/assets/bg-desktop.webp" type="image/webp" />
        <img
          src="/assets/bg-mobile.webp"
          alt=""
          width={1024}
          height={1536}
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
      </picture>

      {/* Edge-anchored mobile/portrait bows & rainbow (fetched only on viewports < 1024px) */}
      <div className="block lg:hidden fixed inset-0 pointer-events-none">
        <picture>
          <source media="(max-width: 1023px)" srcSet="/assets/mobile-bow-tr.webp" type="image/webp" />
          <img
            src={TRANSPARENT_PIXEL}
            alt=""
            width={145}
            height={150}
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute top-0 right-0 w-[86px] min-[390px]:w-[98px] sm:w-[126px] md:w-[144px] h-auto object-contain"
          />
        </picture>
        <picture>
          <source media="(max-width: 1023px)" srcSet="/assets/mobile-bow-ml.webp" type="image/webp" />
          <img
            src={TRANSPARENT_PIXEL}
            alt=""
            width={130}
            height={185}
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute top-[54%] left-0 w-[64px] min-[390px]:w-[74px] sm:w-[98px] md:w-[116px] h-auto object-contain"
          />
        </picture>
        <picture>
          <source media="(max-width: 1023px)" srcSet="/assets/mobile-bow-bl.webp" type="image/webp" />
          <img
            src={TRANSPARENT_PIXEL}
            alt=""
            width={164}
            height={156}
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute bottom-0 left-0 w-[88px] min-[390px]:w-[100px] sm:w-[128px] md:w-[148px] h-auto object-contain"
          />
        </picture>
        <picture>
          <source media="(max-width: 1023px)" srcSet="/assets/mobile-rainbow-br.webp" type="image/webp" />
          <img
            src={TRANSPARENT_PIXEL}
            alt=""
            width={150}
            height={350}
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute bottom-[7%] right-0 w-[84px] min-[390px]:w-[96px] sm:w-[124px] md:w-[144px] h-auto object-contain opacity-95"
          />
        </picture>

        {/* Delicate floating pastel stars framing the upper vertical emblem & tabs */}
        <SparkleStar
          variant="blue"
          className="absolute top-[3.5%] left-[31%] w-5 h-5 sm:w-6 sm:h-6 opacity-90 drop-shadow-[0_0_6px_rgba(140,210,255,0.65)]"
        />
        <SparkleStar
          variant="blue"
          className="absolute top-[25%] left-[7%] w-5 h-5 sm:w-6 sm:h-6 opacity-85"
        />
        <SparkleStar
          variant="blue"
          className="absolute top-[25.5%] right-[12%] w-5 h-5 sm:w-6 sm:h-6 opacity-85"
        />
        <SparkleStar
          variant="yellow"
          className="absolute top-[24.5%] right-[3.5%] w-4 h-4 sm:w-5 sm:h-5 opacity-85"
        />
        <SparkleStar
          variant="blue"
          className="absolute bottom-[3%] left-[40%] w-4 h-4 sm:w-5 sm:h-5 opacity-85"
        />
        <SparkleStar
          variant="pink"
          className="absolute bottom-[3.5%] right-[18%] w-4 h-4 sm:w-5 sm:h-5 opacity-80"
        />
      </div>
    </div>
  );
}
