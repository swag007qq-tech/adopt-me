interface AdoptMeFloatingLogoProps {
  className?: string;
  imgClassName?: string;
  showGroundShadow?: boolean;
  priority?: 'high' | 'auto';
}

function FourPointStar({
  className,
  fill,
  stroke,
}: {
  className: string;
  fill: string;
  stroke: string;
}) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className} fill="none">
      <path
        d="M16 2.5C17.6 10.6 21.4 14.4 29.5 16C21.4 17.6 17.6 21.4 16 29.5C14.4 21.4 10.6 17.6 2.5 16C10.6 14.4 14.4 10.6 16 2.5Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FacetedCrystalGem({
  className,
  outerFill,
  innerFill,
  highlightFill,
}: {
  className: string;
  outerFill: string;
  innerFill: string;
  highlightFill: string;
}) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className} fill="none">
      <polygon points="16,2 30,16 16,30 2,16" fill={outerFill} />
      <polygon points="16,6.5 25.5,16 16,25.5 6.5,16" fill={innerFill} />
      <polygon points="16,2 25.5,16 16,16" fill={highlightFill} opacity="0.65" />
    </svg>
  );
}

export function AdoptMeFloatingLogo({
  className = '',
  imgClassName = '',
  showGroundShadow = true,
  priority = 'high',
}: AdoptMeFloatingLogoProps) {
  return (
    <div
      className={`relative inline-flex flex-col items-center justify-center select-none pointer-events-none ${className}`}
    >
      {/* Floating 3D Adopt Me emblem + surrounding pastel stars & faceted gems */}
      <div className="relative animate-logo-float flex items-center justify-center">
        {/* Top-left pale gold sparkle */}
        <FourPointStar
          fill="#f8e8a8"
          stroke="#e8cf78"
          className="animate-logo-gem [animation-duration:2.8s] [animation-delay:0.1s] absolute top-[4%] left-[7%] w-3.5 h-3.5 sm:w-4 sm:h-4"
        />
        {/* Top-left bright cyan tiny star */}
        <FourPointStar
          fill="#a9ebff"
          stroke="#72d2f6"
          className="animate-logo-gem [animation-duration:3.2s] [animation-delay:0.6s] absolute top-[0%] left-[18%] w-3 h-3 sm:w-3.5 sm:h-3.5"
        />
        {/* Top-left large golden 4-point star */}
        <FourPointStar
          fill="#fce594"
          stroke="#ecc55d"
          className="animate-logo-gem [animation-duration:3.4s] [animation-delay:0.2s] absolute top-[0.5%] left-[25%] w-6 h-6 sm:w-7 sm:h-7 drop-shadow-[0_2px_6px_rgba(246,204,96,0.45)]"
        />
        {/* Top-center mint/teal star */}
        <FourPointStar
          fill="#9ae9e6"
          stroke="#65cfd0"
          className="animate-logo-gem [animation-duration:2.9s] [animation-delay:0.9s] absolute -top-[1%] left-[38%] w-4 h-4 sm:w-5 sm:h-5"
        />

        {/* Top-right lilac faceted crystal gem */}
        <FacetedCrystalGem
          outerFill="#b5a5ea"
          innerFill="#dfd5ff"
          highlightFill="#ffffff"
          className="animate-logo-gem [animation-duration:3.5s] [animation-delay:0.3s] absolute top-[0%] right-[24%] w-6 h-6 sm:w-7 sm:h-7 drop-shadow-[0_3px_8px_rgba(164,140,234,0.45)]"
        />
        {/* Top-right coral-pink star */}
        <FourPointStar
          fill="#ffaad5"
          stroke="#f382bc"
          className="animate-logo-gem [animation-duration:3.1s] [animation-delay:0.7s] absolute top-[3%] right-[6%] w-5 h-5 sm:w-6 sm:h-6"
        />

        {/* Mid-left rose faceted gem */}
        <FacetedCrystalGem
          outerFill="#e4b1e6"
          innerFill="#fce1fd"
          highlightFill="#ffffff"
          className="animate-logo-gem [animation-duration:3.3s] [animation-delay:0.5s] absolute top-[25%] left-[4%] w-4 h-4 sm:w-5 sm:h-5"
        />
        {/* Mid-left pink sparkle */}
        <FourPointStar
          fill="#f7a9d5"
          stroke="#e57cb8"
          className="animate-logo-gem [animation-duration:2.7s] [animation-delay:1.1s] absolute top-[35%] left-[0.5%] w-5 h-5 sm:w-6 sm:h-6"
        />

        {/* Mid-right aqua faceted gem */}
        <FacetedCrystalGem
          outerFill="#87dede"
          innerFill="#cafaf8"
          highlightFill="#ffffff"
          className="animate-logo-gem [animation-duration:3.2s] [animation-delay:0.4s] absolute top-[23%] right-[2%] w-6 h-6 sm:w-7 sm:h-7 drop-shadow-[0_3px_8px_rgba(120,218,220,0.4)]"
        />
        {/* Mid-right pale gold gem */}
        <FourPointStar
          fill="#f7e39c"
          stroke="#e3c569"
          className="animate-logo-gem [animation-duration:2.9s] [animation-delay:0.8s] absolute top-[35%] right-[1%] w-4 h-4 sm:w-5 sm:h-5"
        />

        {/* Lower-left gold & lilac sparkles */}
        <FourPointStar
          fill="#f8e59d"
          stroke="#e6c466"
          className="animate-logo-gem [animation-duration:3.0s] [animation-delay:0.25s] absolute bottom-[21%] left-[1%] w-4 h-4 sm:w-5 sm:h-5"
        />
        <FacetedCrystalGem
          outerFill="#cab9ef"
          innerFill="#ebe2ff"
          highlightFill="#ffffff"
          className="animate-logo-gem [animation-duration:3.6s] [animation-delay:1.0s] absolute bottom-[12%] left-[5%] w-5 h-5 sm:w-6 sm:h-6"
        />

        {/* Lower-right aqua & gold sparkles */}
        <FacetedCrystalGem
          outerFill="#9ce8e4"
          innerFill="#dafcf9"
          highlightFill="#ffffff"
          className="animate-logo-gem [animation-duration:3.1s] [animation-delay:0.55s] absolute bottom-[21%] right-[1%] w-4 h-4 sm:w-5 sm:h-5"
        />
        <FourPointStar
          fill="#f6e39b"
          stroke="#e1be5b"
          className="animate-logo-gem [animation-duration:2.85s] [animation-delay:0.15s] absolute bottom-[8%] right-[6%] w-4 h-4 sm:w-5 sm:h-5"
        />

        <img
          src="/assets/adopt-me-emblem.webp"
          alt="Adopt Me — единорог, черепаха и щенок на радуге"
          width={435}
          height={449}
          fetchPriority={priority}
          decoding="async"
          referrerPolicy="no-referrer"
          className={`relative z-10 h-auto object-contain drop-shadow-[0_14px_26px_rgba(218,112,188,0.28)] ${imgClassName}`}
        />
      </div>

      {/* Soft grounded shadow breathing in sync with the floating logo */}
      {showGroundShadow && (
        <div
          aria-hidden="true"
          className="animate-logo-shadow -mt-2 sm:-mt-3 w-[68%] h-4 sm:h-5 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(204,96,172,0.34)_0%,rgba(226,136,204,0.12)_58%,transparent_80%)] blur-[3px]"
        />
      )}
    </div>
  );
}
