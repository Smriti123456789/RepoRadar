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
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          viewBox="0 0 64 64"
          className="h-full w-full drop-shadow-[0_0_14px_rgba(139,92,246,0.55)]"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="rr-ring" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="50%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#3b82f6" />
            </linearGradient>
          </defs>
          <circle
            cx="32"
            cy="32"
            r="28"
            stroke="url(#rr-ring)"
            strokeWidth="2.2"
            strokeOpacity="0.9"
          />
          <circle
            cx="32"
            cy="32"
            r="19"
            stroke="#8b5cf6"
            strokeWidth="1.4"
            strokeDasharray="4 4"
            strokeOpacity="0.65"
          />
          <circle
            cx="32"
            cy="32"
            r="10"
            stroke="#22d3ee"
            strokeWidth="1.4"
            strokeOpacity="0.7"
          />
          <path
            d="M32 32 L52 16"
            stroke="#22d3ee"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="32" cy="32" r="4" fill="#22d3ee" />
          <circle cx="48" cy="19" r="3" fill="#a855f7" />
          <circle cx="19" cy="44" r="2.5" fill="#38bdf8" />
        </svg>
      </div>
      {showWordmark && (
        <span className="font-display text-lg font-bold tracking-tight text-white">
          Repo<span className="bg-gradient-to-r from-violet-400 to-cyan-300 bg-clip-text text-transparent">Radar</span>
        </span>
      )}
    </div>
  );
}
