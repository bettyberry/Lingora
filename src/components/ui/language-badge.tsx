interface LanguageBadgeProps {
  code: string;
  size?: "sm" | "md";
}

export function LanguageBadge({ code, size = "md" }: LanguageBadgeProps) {
  const dim = size === "sm" ? "h-6 w-6 text-[10px]" : "h-11 w-11 text-xs";

  if (code === "en") {
    return (
      <svg
        viewBox="0 0 32 32"
        className={`${dim} shrink-0 rounded-full border border-[#E6E0F8]`}
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="16" fill="#1E3A8A" />
        <path d="M0 0L32 32M32 0L0 32" stroke="#FFFFFF" strokeWidth="5" />
        <path d="M0 0L32 32M32 0L0 32" stroke="#DC2626" strokeWidth="2.4" />
        <path d="M16 0V32M0 16H32" stroke="#FFFFFF" strokeWidth="7" />
        <path d="M16 0V32M0 16H32" stroke="#DC2626" strokeWidth="4" />
      </svg>
    );
  }

  if (code === "am" || code === "om" || code === "ti") {
    return (
      <svg
        viewBox="0 0 32 32"
        className={`${dim} shrink-0 rounded-full border border-[#E6E0F8]`}
        aria-hidden="true"
      >
        <rect width="32" height="11" fill="#16A34A" />
        <rect y="11" width="32" height="10" fill="#FACC15" />
        <rect y="21" width="32" height="11" fill="#DC2626" />
        <circle cx="16" cy="16" r="5" fill="#1D4ED8" />
        <circle cx="16" cy="16" r="2.2" fill="#FACC15" />
      </svg>
    );
  }

  if (code === "fr") {
    return (
      <svg
        viewBox="0 0 32 32"
        className={`${dim} shrink-0 rounded-full border border-[#E6E0F8]`}
        aria-hidden="true"
      >
        <rect width="11" height="32" fill="#1D4ED8" />
        <rect x="11" width="10" height="32" fill="#FFFFFF" />
        <rect x="21" width="11" height="32" fill="#DC2626" />
      </svg>
    );
  }

  if (code === "de") {
    return (
      <svg
        viewBox="0 0 32 32"
        className={`${dim} shrink-0 rounded-full border border-[#E6E0F8]`}
        aria-hidden="true"
      >
        <rect width="32" height="11" fill="#111827" />
        <rect y="11" width="32" height="10" fill="#DC2626" />
        <rect y="21" width="32" height="11" fill="#FACC15" />
      </svg>
    );
  }

  if (code === "es") {
    return (
      <svg
        viewBox="0 0 32 32"
        className={`${dim} shrink-0 rounded-full border border-[#E6E0F8]`}
        aria-hidden="true"
      >
        <rect width="32" height="8" fill="#DC2626" />
        <rect y="8" width="32" height="16" fill="#FACC15" />
        <rect y="24" width="32" height="8" fill="#DC2626" />
      </svg>
    );
  }

  if (code === "ja") {
    return (
      <svg
        viewBox="0 0 32 32"
        className={`${dim} shrink-0 rounded-full border border-[#E6E0F8]`}
        aria-hidden="true"
      >
        <rect width="32" height="32" fill="#FFFFFF" />
        <circle cx="16" cy="16" r="7" fill="#DC2626" />
      </svg>
    );
  }

  if (code === "ko") {
    return (
      <svg
        viewBox="0 0 32 32"
        className={`${dim} shrink-0 rounded-full border border-[#E6E0F8]`}
        aria-hidden="true"
      >
        <rect width="32" height="32" fill="#FFFFFF" />
        <path d="M16 9A7 7 0 0 1 16 23A3.5 3.5 0 0 1 16 16A3.5 3.5 0 0 0 16 9Z" fill="#DC2626" />
        <path d="M16 23A7 7 0 0 1 16 9A3.5 3.5 0 0 1 16 16A3.5 3.5 0 0 0 16 23Z" fill="#1D4ED8" />
      </svg>
    );
  }

  return (
    <span
      className={`${dim} inline-flex shrink-0 items-center justify-center rounded-full bg-[#EFEBF9] font-bold uppercase text-[#6B4CE6]`}
      aria-hidden="true"
    >
      {code}
    </span>
  );
}
