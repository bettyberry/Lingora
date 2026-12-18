import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Heart,
  Play,
  ShieldCheck,
  Smile,
  Star,
  Volume2,
  Zap,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { SampleConversationPreview } from "@/components/landing/sample-conversation-preview";
import { BrandMark } from "@/components/ui/brand-mark";
import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LanguageBadge } from "@/components/ui/language-badge";
import { SUPPORTED_LANGUAGES } from "@/lib/constants/catalog";
import { getAuthenticatedContext } from "@/lib/supabase/server";

const FEATURE_STRIP = [
  {
    icon: Zap,
    title: "Real-Life",
    subtitle: "Conversations",
  },
  {
    icon: BarChart3,
    title: "Personalized",
    subtitle: "Learning",
  },
  {
    icon: Heart,
    title: "Track Your",
    subtitle: "Progress",
  },
  {
    icon: Smile,
    title: "Learn at Your",
    subtitle: "Own Pace",
  },
];

const FAQS = [
  {
    question: "What if I am a complete beginner and make lots of mistakes?",
    answer:
      "You are welcome here. Lingora adapts to your comfort level, keeps sentences clear, and focuses on helping you express your thoughts without fear of being judged.",
  },
  {
    question: "Which languages can I learn right now?",
    answer:
      "English is available now, with Amharic and English available as explanation languages. Our architecture is ready to add Afaan Oromo and Tigrinya explanations plus Korean, Mandarin Chinese, Japanese, French, German, and Spanish learning tracks in upcoming releases.",
  },
  {
    question: "Does Lingora offer voice conversations yet?",
    answer:
      "Our current release focuses on reliable, distraction-free text conversations so you can think and reply comfortably. Real speech recognition and text-to-speech voice mode are planned for our next phase—and we never ask for microphone permission until voice mode is live.",
  },
  {
    question: "Who can see my practice conversations?",
    answer:
      "Only you. Conversations are protected by strict row-level database isolation, and you can manage retention settings or delete transcripts directly from your Privacy & Settings page.",
  },
];

export default async function LandingPage() {
  const auth = await getAuthenticatedContext();
  const primaryHref = auth ? "/dashboard" : "/auth/sign-up";

  const showcaseOrder = ["en", "es", "fr", "de", "ja"] as const;
  const showcaseLanguages = showcaseOrder
    .map((code) => SUPPORTED_LANGUAGES.find((lang) => lang.code === code))
    .filter((lang): lang is NonNullable<typeof lang> => Boolean(lang));

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-[#F4F0FE] to-[#F7F5FF] text-[#1E1740]">
      <header className="sticky top-0 z-30 bg-[#FAF8FF]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <BrandMark href="/" />

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 text-sm font-medium text-[#2A2250] md:flex"
          >
            <a href="#how-it-works" className="hover:text-[#6B4CE6]">
              Features
            </a>
            <a href="#languages" className="hover:text-[#6B4CE6]">
              Languages
            </a>
            <a href="#sample-conversation" className="hover:text-[#6B4CE6]">
              Experience
            </a>
            <a href="#faq" className="hover:text-[#6B4CE6]">
              About
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {auth ? (
              <LinkButton href="/dashboard" size="sm">
                Open dashboard
              </LinkButton>
            ) : (
              <>
                <LinkButton
                  href="/auth/sign-in"
                  variant="outline"
                  size="sm"
                  className="border-[#E5DDF9] bg-white/85 px-5"
                >
                  Log in
                </LinkButton>
                <LinkButton href="/auth/sign-up" size="sm" className="px-5">
                  Get Started
                </LinkButton>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero anchored cleanly to right edge matching reference screenshot */}
        <section className="relative overflow-hidden pb-12 pt-4 sm:pt-8">
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="relative z-10 py-4 lg:col-span-6 lg:py-8">
                <h1 className="text-5xl font-extrabold leading-[1.02] tracking-tight text-[#1E1740] sm:text-[60px] lg:text-[66px]">
                  Learn
                  <br />
                  Languages
                  <br />
                  <span className="relative inline-block">
                    Naturally
                    <svg
                      className="absolute -bottom-2.5 left-0 w-full"
                      viewBox="0 0 280 14"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M4 10C78 3 198 2 276 9"
                        stroke="#6B4CE6"
                        strokeWidth="5.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h1>

                <p className="mt-7 text-lg font-bold text-[#1E1740] sm:text-xl">
                  Practice. Speak. Belong.
                </p>

                <p className="mt-2.5 max-w-md text-base leading-relaxed text-[#4E476E]">
                  Your friendly AI language tutor for real conversations, confidence,
                  and finding your voice—one conversation at a time.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-5">
                  <LinkButton href={primaryHref} size="lg" className="px-7">
                    Start Learning Free
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </LinkButton>
                  <a
                    href="#sample-conversation"
                    className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#1E1740] transition-colors hover:text-[#6B4CE6]"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border-[1.8px] border-[#1E1740] text-[#1E1740]">
                      <Play className="ml-0.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    </span>
                    See Preview
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative mx-auto h-[350px] w-full max-w-[540px] sm:h-[450px] lg:-mr-6">
                  <Image
                    src="/images/lingora-owl-hero.png"
                    alt="Friendly purple Lingora owl mascot wearing headphones on a leafy branch"
                    fill
                    priority
                    className="object-contain object-right"
                  />
                </div>
              </div>
            </div>

            {/* Frosted Lavender 4-Pillar Strip matching reference */}
            <div className="relative z-10 mt-2 grid divide-y divide-white/80 rounded-[26px] border border-white bg-[#EFE8FE]/88 px-4 py-3 shadow-[0_14px_40px_rgba(107,76,230,0.1)] backdrop-blur-sm sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
              {FEATURE_STRIP.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex flex-col items-center px-4 py-3.5 text-center"
                  >
                    {idx === 3 ? (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#6446E3] text-white">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    ) : (
                      <Icon
                        className={`h-6 w-6 text-[#6446E3] ${
                          idx === 0 || idx === 2 ? "fill-[#6446E3]" : ""
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <p className="mt-2.5 text-sm font-bold leading-snug text-[#1E1740]">
                      {item.title}
                      <br />
                      {item.subtitle}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* A kinder, smarter way split section */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="text-3xl font-extrabold leading-tight text-[#1E1740] sm:text-4xl">
                A kinder, smarter way
                <br />
                to learn languages
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-[#4E476E] sm:text-base">
                Build confidence with supportive AI, proven methods, and a calm,
                encouraging learning experience.
              </p>
              <div className="mt-6">
                <LinkButton href={primaryHref} className="px-6">
                  Explore Features
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </LinkButton>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-64 w-full overflow-hidden rounded-tl-[72px] rounded-tr-[38px] rounded-bl-[40px] rounded-br-[78px] border border-white/85 shadow-[0_16px_40px_rgba(107,76,230,0.14)] sm:h-72">
                <Image
                  src="/images/lingora-landmarks.jpg"
                  alt="Pastel illustration of landmarks and river scenery"
                  fill
                  className="object-cover object-[28%_55%]"
                />
                <div className="absolute right-6 top-5 inline-flex items-center gap-2.5 rounded-full bg-white/95 px-4 py-2 text-sm font-bold text-[#1E1740] shadow-[0_8px_24px_rgba(30,23,64,0.12)] sm:text-base">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EBE3FD] text-[#653AE4]">
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  Bonjour! 👋
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Popular Languages with circular flags + Testimonial CTA Banner */}
        <section id="languages" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-extrabold text-[#1E1740]">
              Popular Languages
            </h2>
            <Link
              href={primaryHref}
              className="text-xs font-semibold text-[#5E35DA] hover:underline"
            >
              Explore all →
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {showcaseLanguages.map((lang) => (
              <Card
                key={lang.code}
                className="rounded-[22px] border-[#EDE8FA] px-4 py-5 text-center shadow-[0_8px_24px_rgba(107,76,230,0.06)]"
              >
                <div className="flex justify-center">
                  <LanguageBadge code={lang.code} size="md" />
                </div>
                <h3 className="mt-3 text-[15px] font-bold text-[#1E1740]">
                  {lang.name}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-[#5C567A]">
                  {lang.code === "en" ? "Native" : lang.nativeName}
                </p>
              </Card>
            ))}
          </div>

          {/* Purple Gradient Testimonial & CTA Banner */}
          <div className="relative mt-8 flex flex-col items-center justify-between gap-6 overflow-hidden rounded-[28px] bg-gradient-to-r from-[#5D36D6] via-[#6B45E6] to-[#876AF6] px-7 py-6 text-white shadow-[0_16px_40px_rgba(107,76,230,0.28)] sm:flex-row sm:px-9 sm:py-7">
            {/* Soft botanical leaves at bottom-right matching reference */}
            <svg
              className="pointer-events-none -bottom-1 right-2 absolute h-24 w-24 opacity-90"
              viewBox="0 0 110 110"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M74 108C72 78 58 48 34 26"
                stroke="#6D9B68"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <ellipse
                cx="34"
                cy="34"
                rx="10"
                ry="22"
                transform="rotate(-24 34 34)"
                fill="#80B979"
              />
              <ellipse
                cx="64"
                cy="50"
                rx="11"
                ry="23"
                transform="rotate(26 64 50)"
                fill="#8BC484"
              />
              <ellipse
                cx="42"
                cy="74"
                rx="10"
                ry="20"
                transform="rotate(-38 42 74)"
                fill="#76AD6F"
              />
              <ellipse
                cx="82"
                cy="84"
                rx="10"
                ry="21"
                transform="rotate(34 82 84)"
                fill="#7BB474"
              />
            </svg>

            <div className="relative z-10 flex flex-col items-center gap-5 sm:flex-row sm:gap-6">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-[3px] border-[#DFD3FC]/85 bg-[#DFD3FC] shadow-sm sm:h-24 sm:w-24">
                <Image
                  src="/images/testimonial-sarah.svg"
                  alt="Sarah M."
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>

              <div className="text-center sm:text-left">
                <p className="max-w-lg text-sm font-medium leading-relaxed text-white sm:text-[15.5px]">
                  &ldquo;Lingora makes learning languages so enjoyable. I finally feel
                  confident speaking Spanish!&rdquo;
                </p>
                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <span className="text-sm font-bold text-white">Sarah M.</span>
                  <span className="inline-flex items-center gap-0.5" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star
                        key={index}
                        className="h-4 w-4 fill-[#FFC233] text-[#FFC233]"
                        aria-hidden="true"
                      />
                    ))}
                  </span>
                </div>
              </div>
            </div>

            <LinkButton
              href={primaryHref}
              variant="outline"
              size="lg"
              className="relative z-10 shrink-0 border-white bg-white px-6 text-[#1E1740] shadow-[0_6px_18px_rgba(30,23,64,0.14)] hover:bg-[#F7F4FF]"
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </div>
        </section>

        {/* Interactive Sample Conversation */}
        <section id="sample-conversation" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="mb-5">
            <h2 className="text-2xl font-bold text-[#1E1740]">
              See how a Lingora chat feels
            </h2>
            <p className="mt-1 text-sm text-[#5C567A]">
              Toggle between Amharic and English gentle explanation notes.
            </p>
          </div>
          <SampleConversationPreview />
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-6xl px-4 pb-16 pt-4 sm:px-6">
          <div className="grid gap-4 md:grid-cols-2">
            {FAQS.map((item) => (
              <Card key={item.question} className="p-5">
                <h3 className="text-sm font-bold text-[#1E1740]">
                  {item.question}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5C567A] sm:text-sm">
                  {item.answer}
                </p>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E8E2FA] bg-[#F6F4FF] py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <BrandMark href="/" size="sm" />
            <p className="mt-1.5 text-xs text-[#5C567A]">
              Find your voice. One conversation at a time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[#5C567A]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#6B4CE6]" aria-hidden="true" />
              Private, user-owned transcripts
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-[#6B4CE6]" aria-hidden="true" />
              Vocabulary &amp; gentle reflection
            </span>
            <Link href="/auth/sign-in" className="font-semibold text-[#6B4CE6] hover:underline">
              Log in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
