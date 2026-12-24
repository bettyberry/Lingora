import { Mail, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { AuthCornerGlobeIllustration } from "@/components/auth/login-owl-artwork";

interface AuthSplitShellProps {
  mode: "sign-in" | "sign-up";
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthSplitShell({
  mode,
  title,
  subtitle,
  children,
}: AuthSplitShellProps) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#EFE7FE] via-[#E9DDFC] to-[#E1D2FA] px-4 py-6 sm:py-8">
      {/* Floating outer background orbs */}
      <div
        className="pointer-events-none absolute left-[2%] top-[-4%] h-64 w-64 rounded-full bg-[#D8C7FA]/55 blur-[1px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute left-[21%] top-[5%] hidden h-5 w-5 rounded-full bg-[#D9CAFB]/75 sm:block"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-20 -left-16 h-72 w-72 rounded-full bg-[#D6C6FA]/45"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-20 -right-12 h-80 w-80 rounded-full bg-[#D2C0FA]/55"
        aria-hidden="true"
      />

      {/* Wrapper allowing top-right burst rays to sit on the outer card corner */}
      <div className="relative z-10 w-full max-w-[820px]">
        {/* Three purple burst strokes radiating from top-right card corner */}
        <svg
          className="pointer-events-none absolute -right-2 -top-5 z-20 h-9 w-9 text-[#8D6CE8] sm:-right-3 sm:-top-6 sm:h-10 sm:w-10"
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          <path d="M12 22L16 6" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M22 25L35 12" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M26 34L42 30" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
        </svg>

        <div className="relative grid w-full overflow-hidden rounded-[30px] border-[1.5px] border-white/85 bg-gradient-to-b from-[#F4EDFF] via-[#ECE2FD] to-[#E7DAFC] shadow-[0_24px_64px_rgba(105,70,225,0.18)] md:grid-cols-[46fr_54fr]">
          {/* Left Illustration Panel */}
          <div className="relative flex flex-col items-center justify-center gap-4 overflow-hidden px-5 py-5 text-center sm:gap-6 sm:px-7 sm:py-8">
            {/* Soft dreamy cloud highlights */}
            <div
              className="pointer-events-none -left-10 -top-8 absolute h-40 w-40 rounded-full bg-white/35 blur-xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none -bottom-8 -left-10 absolute h-36 w-52 rounded-full bg-white/30 blur-lg"
              aria-hidden="true"
            />

            {/* Brand lockup + tagline */}
            <div className="relative z-10 flex flex-col items-center">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl focus-visible:outline-2"
                aria-label="Lingora home"
              >
                <span className="relative h-10 w-10 shrink-0">
                  <Image
                    src="/images/lingora-owl-logo.svg"
                    alt=""
                    fill
                    unoptimized
                    sizes="40px"
                    className="object-contain"
                  />
                </span>
                <span className="text-[26px] font-extrabold leading-none tracking-[-0.03em] text-[#221749]">
                  Lingora
                </span>
              </Link>

              <p className="mt-1 text-[13.5px] font-semibold tracking-[-0.01em] text-[#5B35D5]">
                Learn. Practice. Grow.
              </p>

              <svg
                className="mt-0.5 h-[6px] w-[112px]"
                viewBox="0 0 124 7"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M3 5C38 2 86 2 121 5"
                  stroke="#C9B3FA"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* Central Owl Mascot matching landing page avatar */}
            <div className="relative z-10 flex w-full items-center justify-center">
              <div className="relative h-[150px] w-full max-w-[220px] sm:h-[225px] sm:max-w-[295px]">
                <Image
                  src="/images/lingora-owl-hero.png"
                  alt="Friendly purple Lingora owl mascot wearing headphones on a leafy branch"
                  fill
                  priority
                  sizes="(max-width: 768px) 270px, 295px"
                  className="object-contain drop-shadow-[0_10px_22px_rgba(95,60,210,0.08)]"
                />
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-[#FEFDFF] px-6 pb-10 pt-6 sm:px-10 sm:pb-11 sm:pt-7 md:rounded-l-[30px]">
            {/* Faint pale-lavender cloud silhouettes matching reference */}
            <div
              className="pointer-events-none -right-8 top-4 absolute h-24 w-40 rounded-full bg-[#F4EFFE]/60 blur-md"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none bottom-4 right-0 absolute h-20 w-44 rounded-full bg-[#F5F0FE]/65 blur-md"
              aria-hidden="true"
            />

            <div className="relative z-10 mx-auto w-full max-w-[350px]">
              <div className="text-center">
                <h1 className="text-[25px] font-extrabold tracking-[-0.025em] text-[#1D1542] sm:text-[28px]">
                  {title}
                </h1>
                <p className="mt-1 text-[13px] font-medium text-[#3C345E]">
                  {subtitle}
                </p>
              </div>

              {/* Log in / Sign up pill switcher */}
              <div className="mt-4 grid grid-cols-2 rounded-full border border-[#E6DDF9] bg-[#FDFCFE] p-[3px] shadow-[0_1px_4px_rgba(107,76,230,0.04)]">
                <Link
                  href="/auth/sign-in"
                  className={`inline-flex items-center justify-center gap-2 rounded-full py-1.5 text-[13px] font-semibold transition-all ${mode === "sign-in"
                    ? "bg-gradient-to-r from-[#653AE4] to-[#7448EC] text-white shadow-[0_4px_12px_rgba(101,58,228,0.28)]"
                    : "text-[#1E1740] hover:text-[#5E35DA]"
                    }`}
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Log in
                </Link>
                <Link
                  href="/auth/sign-up"
                  className={`inline-flex items-center justify-center gap-2 rounded-full py-1.5 text-[13px] font-semibold transition-all ${mode === "sign-up"
                    ? "bg-gradient-to-r from-[#653AE4] to-[#7448EC] text-white shadow-[0_4px_12px_rgba(101,58,228,0.28)]"
                    : "text-[#1E1740] hover:text-[#5E35DA]"
                    }`}
                >
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign up
                </Link>
              </div>

              <div className="mt-4">{children}</div>
            </div>

            {/* Bottom-right globe + dashed trail + paper airplane */}
            <AuthCornerGlobeIllustration className="pointer-events-none absolute bottom-0 right-4 hidden h-[60px] w-[140px] sm:right-6 sm:block" />
          </div>
        </div>
      </div>
    </div>
  );
}
