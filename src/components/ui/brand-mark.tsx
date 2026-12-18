import Image from "next/image";
import Link from "next/link";

interface BrandMarkProps {
  href?: string;
  size?: "sm" | "md";
  tone?: "dark" | "light";
}

export function BrandMark({
  href = "/",
  size = "md",
  tone = "dark",
}: BrandMarkProps) {
  const dim = size === "sm" ? "h-8 w-8" : "h-10 w-10";
  const textSize = size === "sm" ? "text-lg" : "text-xl";
  const textColor = tone === "light" ? "text-white" : "text-[#1E1740]";

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-xl focus-visible:outline-2"
      aria-label="Lingora home"
    >
      <span className={`relative ${dim} shrink-0`}>
        <Image
          src="/images/lingora-owl-logo.svg"
          alt=""
          fill
          unoptimized
          sizes="40px"
          className="object-contain"
        />
      </span>
      <span className={`${textSize} font-bold tracking-tight ${textColor}`}>
        Lingora
      </span>
    </Link>
  );
}
