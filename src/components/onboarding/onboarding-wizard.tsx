"use client";

import {
  AlertCircle,
  ArrowRight,
  Award,
  Briefcase,
  Check,
  Coffee,
  GraduationCap,
  Laptop,
  Plane,
  ShieldCheck,
  Users,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LanguageBadge } from "@/components/ui/language-badge";
import {
  LEARNING_GOALS,
  LEARNING_STYLES,
  PROFICIENCY_LEVELS,
  SUPPORTED_LANGUAGES,
} from "@/lib/constants/catalog";
import { onboardingSchema } from "@/lib/validation/schemas";
import type {
  LearningGoal,
  LearningStyle,
  ProficiencyLevel,
} from "@/types/domain";

interface OnboardingWizardProps {
  initialName?: string | null;
  aiProviderLabel: string;
  isExternalCloudAi: boolean;
}

const STEP_REASSURANCE = [
  "You are welcome here. Share the name you would like your partner to use.",
  "It's okay if you're just starting. Pick the language you prefer for explanations.",
  "You don't need to be perfect. Choose a comfort level that feels right today.",
  "We'll learn at your pace. Select the real-life goals you care about most.",
];

const GOAL_ICONS: Record<LearningGoal, React.ComponentType<{ className?: string }>> = {
  job_interviews: Briefcase,
  university_academic: GraduationCap,
  scholarships: Award,
  remote_work: Laptop,
  professional_meetings: Users,
  everyday_communication: Coffee,
  international_travel: Plane,
};

export function OnboardingWizard({
  initialName,
  aiProviderLabel,
  isExternalCloudAi,
}: OnboardingWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [preferredName, setPreferredName] = useState(initialName ?? "");
  const [explanationLanguageCode, setExplanationLanguageCode] = useState<"am" | "en">("am");
  const [targetLanguageCode] = useState<"en">("en");
  const [proficiencyLevel, setProficiencyLevel] = useState<ProficiencyLevel>("beginner");
  const [learningGoals, setLearningGoals] = useState<LearningGoal[]>([
    "everyday_communication",
  ]);
  const [learningStyle, setLearningStyle] = useState<LearningStyle>(
    "gentle_conversation"
  );
  const [aiDisclosureAccepted, setAiDisclosureAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function toggleGoal(goal: LearningGoal) {
    setError(null);
    setLearningGoals((prev) =>
      prev.includes(goal) ? prev.filter((item) => item !== goal) : [...prev, goal]
    );
  }

  function handleNext() {
    setError(null);
    if (step === 0 && preferredName.trim().length < 2) {
      setError("Please enter a preferred name (at least 2 characters).");
      return;
    }
    if (step === 3 && learningGoals.length === 0) {
      setError("Choose at least one goal so we can recommend helpful scenarios.");
      return;
    }
    setStep((s) => Math.min(3, s + 1));
  }

  async function handleFinish() {
    setError(null);
    const parsed = onboardingSchema.safeParse({
      preferredName,
      explanationLanguageCode,
      targetLanguageCode,
      proficiencyLevel,
      learningGoals,
      learningStyle,
      aiDisclosureAccepted,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please review your selections.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Unable to save your onboarding details.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while saving. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const explanationLanguages = SUPPORTED_LANGUAGES.filter((l) =>
    ["am", "en", "om", "ti"].includes(l.code)
  );
  const targetLanguages = SUPPORTED_LANGUAGES.filter(
    (l) => l.isLearningEnabled || ["ko", "zh", "ja", "fr", "de", "es"].includes(l.code)
  );

  return (
    <div className="min-h-screen bg-[#F6F4FF] px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-xl">
        <Card className="overflow-hidden rounded-[28px] p-0">
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-1 items-center gap-1.5 min-w-[120px] max-w-[160px]">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`h-2 flex-1 rounded-full transition-colors ${
                      idx <= step ? "bg-[#6B4CE6]" : "bg-[#E8E2FA]"
                    }`}
                  />
                ))}
              </div>
              <BrandMark href="/" size="sm" />
            </div>

            <p className="mt-5 text-xs font-semibold text-[#6B4CE6]">
              {STEP_REASSURANCE[step]}
            </p>

            {error ? (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#D94A4A]/30 bg-[#D94A4A]/8 p-3.5 text-sm text-[#9B2C2C]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            {step === 0 ? (
              <div className="mt-4 space-y-5">
                <h1 className="text-2xl font-bold text-[#1E1740] sm:text-3xl">
                  What should we call you?
                </h1>
                <label htmlFor="preferred-name" className="sr-only">
                  Preferred name
                </label>
                <input
                  id="preferred-name"
                  type="text"
                  value={preferredName}
                  onChange={(e) => setPreferredName(e.target.value)}
                  placeholder="e.g., Selamawit or Dawit"
                  className="w-full rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] px-4 py-3.5 text-base text-[#1E1740] placeholder:text-[#8E87AB]"
                />
              </div>
            ) : null}

            {step === 1 ? (
              <div className="mt-4 space-y-6">
                <div>
                  <h1 className="text-2xl font-bold text-[#1E1740] sm:text-3xl">
                    What languages would you like to use?
                  </h1>
                  <p className="mt-1.5 text-sm text-[#5C567A]">
                    Choose your explanation language and review available tracks.
                  </p>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5C567A]">
                    Explanation language
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2.5">
                    {explanationLanguages.map((lang) => {
                      const enabled = lang.isExplanationEnabled;
                      const selected = explanationLanguageCode === lang.code;
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          disabled={!enabled}
                          onClick={() => {
                            if (lang.code === "am" || lang.code === "en") {
                              setExplanationLanguageCode(lang.code);
                            }
                          }}
                          className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm ${
                            !enabled
                              ? "cursor-not-allowed border-[#E8E2FA] bg-[#FAF9FF] text-[#8E87AB] opacity-70"
                              : selected
                              ? "cursor-pointer border-[#6B4CE6] bg-[#6B4CE6] text-white"
                              : "cursor-pointer border-[#DCD4F4] bg-white text-[#1E1740] hover:bg-[#EFEBF9]"
                          }`}
                        >
                          <LanguageBadge code={lang.code} size="sm" />
                          <span>
                            {lang.name} ({lang.nativeName})
                          </span>
                          {selected ? (
                            <Check className="h-4 w-4" aria-hidden="true" />
                          ) : !enabled ? (
                            <span className="text-[11px] opacity-75">· Soon</span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5C567A]">
                    Language to practise
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2.5">
                    {targetLanguages.map((lang) => {
                      const active =
                        lang.isLearningEnabled && targetLanguageCode === lang.code;
                      return (
                        <div
                          key={lang.code}
                          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold ${
                            active
                              ? "border-[#6B4CE6] bg-[#EFEBF9] text-[#432C9E]"
                              : "border-[#E8E2FA] bg-[#FAF9FF] text-[#8E87AB]"
                          }`}
                        >
                          <LanguageBadge code={lang.code} size="sm" />
                          <span>{lang.name}</span>
                          {active ? (
                            <Check className="h-4 w-4 text-[#6B4CE6]" aria-hidden="true" />
                          ) : (
                            <span className="text-[11px]">· Soon</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="mt-4 space-y-5">
                <div>
                  <h1 className="text-2xl font-bold text-[#1E1740] sm:text-3xl">
                    Your comfort level
                  </h1>
                  <p className="mt-1.5 text-sm text-[#5C567A]">
                    This adjusts vocabulary and sentence length. You can change it
                    anytime.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {PROFICIENCY_LEVELS.map((level) => {
                    const selected = proficiencyLevel === level.value;
                    return (
                      <button
                        key={level.value}
                        type="button"
                        onClick={() => setProficiencyLevel(level.value)}
                        className={`w-full rounded-2xl border px-4 py-3.5 text-left transition-colors cursor-pointer ${
                          selected
                            ? "border-[#6B4CE6] bg-[#6B4CE6] text-white"
                            : "border-[#E6E0F8] bg-[#FAF9FF] text-[#1E1740] hover:bg-[#EFEBF9]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold">{level.label}</span>
                          {selected ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                        </div>
                        <p
                          className={`mt-1 text-xs ${
                            selected ? "text-[#EAE4FE]" : "text-[#5C567A]"
                          }`}
                        >
                          {level.supportiveHint}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="mt-4 space-y-5">
                <div>
                  <h1 className="text-2xl font-bold text-[#1E1740] sm:text-3xl">
                    What brings you to Lingora?
                  </h1>
                  <p className="mt-1 text-sm text-[#5C567A]">
                    Choose one or more goals and your preferred coaching style.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {LEARNING_GOALS.map((goal) => {
                    const active = learningGoals.includes(goal.value);
                    const Icon = GOAL_ICONS[goal.value];
                    return (
                      <button
                        key={goal.value}
                        type="button"
                        onClick={() => toggleGoal(goal.value)}
                        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                          active
                            ? "border-[#6B4CE6] bg-[#6B4CE6] text-white"
                            : "border-[#DCD4F4] bg-white text-[#1E1740] hover:bg-[#EFEBF9]"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        {goal.label}
                      </button>
                    );
                  })}
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5C567A]">
                    Practice style
                  </p>
                  <div className="mt-2 grid gap-2">
                    {LEARNING_STYLES.map((style) => {
                      const selected = learningStyle === style.value;
                      return (
                        <button
                          key={style.value}
                          type="button"
                          onClick={() => setLearningStyle(style.value)}
                          className={`rounded-2xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                            selected
                              ? "border-[#6B4CE6] bg-[#EFEBF9] text-[#1E1740]"
                              : "border-[#E6E0F8] bg-[#FAF9FF] text-[#1E1740] hover:bg-[#EFEBF9]/60"
                          }`}
                        >
                          <p className="text-sm font-bold">{style.label}</p>
                          <p className="mt-0.5 text-xs text-[#5C567A]">
                            {style.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] p-4">
                  <div className="flex items-start gap-2.5 text-xs text-[#1E1740]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#6B4CE6]" aria-hidden="true" />
                    <div>
                      <p className="font-bold">AI &amp; Privacy Disclosure</p>
                      <p className="mt-1 leading-relaxed text-[#5C567A]">
                        Your messages are processed by{" "}
                        <strong className="text-[#1E1740]">{aiProviderLabel}</strong>
                        {isExternalCloudAi ? " (configured cloud AI endpoint)." : "."}{" "}
                        Transcripts stay private to your account and can be deleted
                        anytime.
                      </p>
                    </div>
                  </div>

                  <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-[#1E1740]">
                    <input
                      type="checkbox"
                      checked={aiDisclosureAccepted}
                      onChange={(e) => setAiDisclosureAccepted(e.target.checked)}
                      className="h-4 w-4 rounded border-[#6B4CE6] accent-[#6B4CE6]"
                    />
                    <span>I understand and am ready to begin practising.</span>
                  </label>
                </div>
              </div>
            ) : null}

            <div className="mt-7 flex items-center justify-between border-t border-[#EFEBF9] pt-5">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className="text-sm font-semibold text-[#5C567A] hover:text-[#6B4CE6] cursor-pointer"
                >
                  Back
                </button>
              ) : (
                <span />
              )}

              {step < 3 ? (
                <Button type="button" onClick={handleNext}>
                  Continue
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              ) : (
                <Button type="button" onClick={handleFinish} disabled={saving}>
                  {saving ? "Preparing..." : "Continue"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>

          <div className="relative h-36 w-full border-t border-[#E8E2FA]">
            <Image
              src="/images/lingora-landmarks.jpg"
              alt=""
              fill
              className="object-cover"
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
