import soraTyping from "../../assets/characters/sora-typing.jpg";
import soraOverwhelmed from "../../assets/characters/sora-overwhelmed.jpg";
import soraAmazed from "../../assets/characters/sora-amazed.jpg";
import soraRelieved from "../../assets/characters/sora-relieved.jpg";

export type SoraPose = "typing" | "overwhelmed" | "amazed" | "relieved";

interface CharacterStageProps {
  pose: SoraPose;
  alt: string;
  className?: string;
  glowColor?: "violet" | "cyan" | "blue";
  breathe?: boolean;
}

const POSE_IMAGES: Record<SoraPose, string> = {
  typing: soraTyping,
  overwhelmed: soraOverwhelmed,
  amazed: soraAmazed,
  relieved: soraRelieved,
};

const GLOW_CLASSES: Record<NonNullable<CharacterStageProps["glowColor"]>, string> = {
  violet: "from-violet-600/35 via-purple-500/15 to-transparent",
  cyan: "from-cyan-400/35 via-blue-500/20 to-transparent",
  blue: "from-blue-500/35 via-violet-500/15 to-transparent",
};

export function CharacterStage({
  pose,
  alt,
  className = "",
  glowColor = "violet",
  breathe = true,
}: CharacterStageProps) {
  return (
    <div className={`relative select-none ${className}`}>
      {/* Volumetric rim-light aura behind Sora */}
      <div
        className={`pointer-events-none absolute -inset-4 rounded-full bg-radial ${GLOW_CLASSES[glowColor]} blur-2xl animate-monitor-glow`}
        aria-hidden="true"
      />
      <div
        className={`relative overflow-hidden rounded-2xl border border-violet-400/20 bg-[#05050a]/80 shadow-[0_24px_64px_rgba(6,6,24,0.85)] ${
          breathe ? "animate-breathe" : ""
        }`}
      >
        <img
          src={POSE_IMAGES[pose]}
          alt={alt}
          className="character-vignette block h-full w-full object-cover object-top"
          loading="lazy"
        />
        {/* Subtle monitor-light reflection sweep */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-violet-950/30 via-transparent to-cyan-400/10"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
