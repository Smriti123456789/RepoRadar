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
    "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-sans text-sm font-semibold tracking-[-0.005em] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5a3cc] cursor-pointer";

  const styles =
    variant === "primary"
      ? "bg-gradient-to-r from-[#f7b2d9] to-[#d8b4fe] text-[#160f24] hover:brightness-105 border border-white/15"
      : "border border-[#d8b4fe]/25 bg-[#1a1326]/85 text-[#f6f4fa] hover:border-[#f5a3cc]/50 hover:text-white";

  return (
    <button className={`${base} ${styles} ${className}`} {...props}>
      {children}
    </button>
  );
}
