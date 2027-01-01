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
  violet: "from-[#FF2E9F]/28 via-[#4CA8FF]/16 to-transparent",
  cyan: "from-[#8ED6FF]/30 via-[#4CA8FF]/18 to-transparent",
  blue: "from-[#4CA8FF]/32 via-[#FF2E9F]/14 to-transparent",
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
        className={`relative overflow-hidden rounded-2xl border border-[#8ED6FF]/25 bg-[#090C12]/90 shadow-[0_24px_64px_rgba(0,0,0,0.85)] ${
          breathe ? "animate-breathe" : ""
        }`}
      >
        <img
          src={POSE_IMAGES[pose]}
          alt={alt}
          className="character-vignette block h-full w-full object-cover object-top"
          loading="lazy"
        />
        {/* Subtle cerulean-to-rose rim reflection */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#4CA8FF]/20 via-transparent to-[#FF2E9F]/12"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
