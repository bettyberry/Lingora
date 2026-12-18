import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-gradient-to-r from-[#6B4CE6] to-[#7D5FF0] text-white border border-[#5B3ED4] hover:from-[#5D3FD8] hover:to-[#6F50E5] shadow-[0_6px_18px_rgba(107,76,230,0.28)]",
  secondary:
    "bg-[#EFEBF9] text-[#432C9E] border border-[#DDD4F6] hover:bg-[#E5DDF7]",
  outline:
    "bg-white text-[#1E1740] border border-[#DCD4F4] hover:bg-[#F6F4FF] shadow-2xs",
  ghost:
    "bg-transparent text-[#453E63] hover:bg-[#EFEBF9] border border-transparent",
  danger:
    "bg-[#D94A4A] text-white border border-[#C03939] hover:bg-[#C03939]",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "px-4 py-2 text-xs sm:text-sm min-h-[38px]",
  md: "px-5 py-2.5 text-sm min-h-[44px]",
  lg: "px-6 py-3 text-sm sm:text-base min-h-[48px]",
};

export function buttonClasses(
  variant: Variant = "primary",
  size: Size = "md",
  className = ""
): string {
  return [
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  ].join(" ");
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonClasses(variant, size, className)}
      {...props}
    >
      {children}
    </button>
  );
}

interface LinkButtonProps {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
}

export function LinkButton({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
}: LinkButtonProps) {
  return (
    <Link href={href} className={buttonClasses(variant, size, className)}>
      {children}
    </Link>
  );
}
