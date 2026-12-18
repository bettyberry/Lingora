interface BotanicalAccentProps {
  className?: string;
  tone?: "sage" | "light";
}

export function BotanicalAccent({
  className = "",
  tone = "sage",
}: BotanicalAccentProps) {
  const stroke = tone === "light" ? "rgba(255,255,255,0.18)" : "rgba(134,179,144,0.45)";
  const fill = tone === "light" ? "rgba(220,212,252,0.14)" : "rgba(147,193,157,0.28)";

  return (
    <svg
      viewBox="0 0 220 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M36 308C42 215 84 128 168 32"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M54 240C20 224 10 190 28 166C56 176 70 208 54 240Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.2"
      />
      <path
        d="M84 192C118 182 146 196 154 222C122 232 96 218 84 192Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.2"
      />
      <path
        d="M94 148C62 128 56 92 78 68C104 86 112 122 94 148Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.2"
      />
      <path
        d="M126 102C160 92 188 108 194 134C162 144 136 128 126 102Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.2"
      />
    </svg>
  );
}

