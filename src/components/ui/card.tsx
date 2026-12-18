import type { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  tone?: "white" | "sand" | "sage" | "forest";
}

const TONE_CLASSES: Record<NonNullable<CardProps["tone"]>, string> = {
  white: "bg-white border-[#E8E2FA]",
  sand: "bg-[#EFEBF9] border-[#E0D7F6]",
  sage: "bg-[#F3EFFF] border-[#DED4F8]",
  forest: "bg-gradient-to-r from-[#5D3FD3] to-[#7D5FF0] border-[#5235C2] text-white",
};

export function Card({ children, className = "", tone = "white" }: CardProps) {
  return (
    <div
      className={`rounded-[22px] border shadow-[0_6px_24px_rgba(107,76,230,0.06)] ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </div>
  );
}
