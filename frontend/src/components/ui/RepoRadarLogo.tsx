interface RepoRadarLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export function RepoRadarLogo({
  size = 36,
  showWordmark = true,
  className = "",
}: RepoRadarLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          viewBox="0 0 64 64"
          className="h-full w-full"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="rr-ring" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#8ED6FF" />
              <stop offset="65%" stopColor="#4CA8FF" />
              <stop offset="100%" stopColor="#FF2E9F" />
            </linearGradient>
          </defs>
          <circle
            cx="32"
            cy="32"
            r="28"
            stroke="url(#rr-ring)"
            strokeWidth="2.2"
            strokeOpacity="0.92"
          />
          <circle
            cx="32"
            cy="32"
            r="19"
            stroke="#4CA8FF"
            strokeWidth="1.4"
            strokeDasharray="4 4"
            strokeOpacity="0.7"
          />
          <circle
            cx="32"
            cy="32"
            r="10"
            stroke="#8ED6FF"
            strokeWidth="1.4"
            strokeOpacity="0.75"
          />
          <path
            d="M32 32 L52 16"
            stroke="#8ED6FF"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="32" cy="32" r="3.8" fill="#8ED6FF" />
          <circle cx="48" cy="19" r="3" fill="#FF2E9F" />
          <circle cx="19" cy="44" r="2.2" fill="#FF62BA" />
        </svg>
      </div>
      {showWordmark && (
        <span className="font-display text-[17px] font-semibold tracking-[-0.02em] text-[#EAEBF0]">
          Repo<span className="text-[#8ED6FF]">Radar</span>
        </span>
      )}
    </div>
  );
}
