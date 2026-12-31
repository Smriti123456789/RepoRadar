import type { ButtonHTMLAttributes, ReactNode } from "react";

interface GlowButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary";
  children: ReactNode;
}

export function GlowButton({
  variant = "primary",
  children,
  className = "",
  ...props
}: GlowButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold tracking-wide transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer";

  const styles =
    variant === "primary"
      ? "bg-gradient-to-r from-violet-600 via-purple-600 to-blue-600 text-white shadow-[0_0_28px_rgba(139,92,246,0.45)] hover:shadow-[0_0_38px_rgba(34,211,238,0.55)] hover:brightness-110 border border-violet-400/40"
      : "border border-violet-500/35 bg-slate-950/75 text-slate-200 hover:border-cyan-400/60 hover:text-cyan-200 hover:bg-slate-900/90";

  return (
    <button className={`${base} ${styles} ${className}`} {...props}>
      {children}
    </button>
  );
}
