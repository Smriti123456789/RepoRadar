import logoImg from "../../assets/reporadar-logo.png";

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
      <img
        src={logoImg}
        alt="RepoRadar logo"
        style={{ height: size, width: "auto" }}
        className="shrink-0 object-contain drop-shadow-[0_0_10px_rgba(255,46,159,0.28)]"
      />
      {showWordmark && (
        <span className="font-display text-[19px] font-bold tracking-[0.02em] text-[#F6F4FA]">
          Repo<span className="text-[#FF62BA]">Radar</span>
        </span>
      )}
    </div>
  );
}
