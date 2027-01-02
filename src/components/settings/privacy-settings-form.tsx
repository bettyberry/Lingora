"use client";

import {
  AlertCircle,
  CheckCircle2,
  Globe,
  KeyRound,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  INTERFACE_LANGUAGES,
  LEARNING_GOALS,
  LEARNING_STYLES,
  PROFICIENCY_LEVELS,
  SUPPORTED_LANGUAGES,
} from "@/lib/constants/catalog";
import { privacySettingsSchema } from "@/lib/validation/schemas";
import type { LearningGoal, LearningStyle, ProficiencyLevel } from "@/types/domain";

interface PrivacySettingsFormProps {
  initialName: string;
  initialRetentionDays: 7 | 30 | 90 | 365;
  initialExplanationLang: "am" | "en";
  initialTargetLang: string;
  initialLevel: ProficiencyLevel;
  initialStyle: LearningStyle;
  initialGoals: LearningGoal[];
  accountEmail: string;
  aiProviderLabel: string;
  aiModel: string;
  isExternalCloudAi: boolean;
  previewMode?: boolean;
  onSaved?: (updated: {
    preferredName: string;
    proficiencyLevel: ProficiencyLevel;
    explanationLanguageCode: "am" | "en";
  }) => void;
}

export function PrivacySettingsForm({
  initialName,
  initialRetentionDays,
  initialExplanationLang,
  initialTargetLang,
  initialLevel,
  initialStyle,
  initialGoals,
  accountEmail,
  aiProviderLabel,
  aiModel,
  isExternalCloudAi,
  previewMode = false,
  onSaved,
}: PrivacySettingsFormProps) {
  const router = useRouter();
  const [preferredName, setPreferredName] = useState(initialName);
  const [retentionDays, setRetentionDays] = useState<7 | 30 | 90 | 365>(
    initialRetentionDays
  );
  const [explanationLanguageCode, setExplanationLanguageCode] = useState<"am" | "en">(
    initialExplanationLang
  );
  const [proficiencyLevel, setProficiencyLevel] =
    useState<ProficiencyLevel>(initialLevel);
  const [learningStyle, setLearningStyle] = useState<LearningStyle>(initialStyle);
  const [learningGoals, setLearningGoals] = useState<LearningGoal[]>(
    initialGoals.length > 0 ? initialGoals : ["everyday_communication"]
  );

  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [historyClearedBanner, setHistoryClearedBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const targetTracks = SUPPORTED_LANGUAGES.filter(
    (lang) =>
      lang.isLearningEnabled ||
      ["ko", "zh", "ja", "fr", "de", "es"].includes(lang.code)
  );

  function toggleGoal(goal: LearningGoal) {
    setLearningGoals((prev) => {
      if (prev.includes(goal)) {
        return prev.length > 1 ? prev.filter((item) => item !== goal) : prev;
      }
      return [...prev, goal];
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSavedBanner(false);
    setError(null);

    const parsed = privacySettingsSchema.safeParse({
      preferredName: preferredName.trim() || undefined,
      transcriptRetentionDays: retentionDays,
      explanationLanguageCode,
      proficiencyLevel,
      learningStyle,
      learningGoals,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please review your settings.");
      return;
    }

    if (previewMode) {
      setSavedBanner(true);
      onSaved?.({
        preferredName: parsed.data.preferredName ?? preferredName,
        proficiencyLevel: parsed.data.proficiencyLevel ?? proficiencyLevel,
        explanationLanguageCode:
          parsed.data.explanationLanguageCode ?? explanationLanguageCode,
      });
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Unable to save settings.");
        return;
      }

      setSavedBanner(true);
      onSaved?.({
        preferredName: parsed.data.preferredName ?? preferredName,
        proficiencyLevel: parsed.data.proficiencyLevel ?? proficiencyLevel,
        explanationLanguageCode:
          parsed.data.explanationLanguageCode ?? explanationLanguageCode,
      });
      router.refresh();
    } catch {
      setError("Network error updating settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleClearHistory() {
    setError(null);
    setHistoryClearedBanner(false);

    if (previewMode) {
      setConfirmClearHistory(false);
      setHistoryClearedBanner(true);
      return;
    }

    setClearingHistory(true);
    try {
      const response = await fetch("/api/settings?scope=history", {
        method: "DELETE",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not clear conversation history.");
        return;
      }
      setConfirmClearHistory(false);
      setHistoryClearedBanner(true);
      router.refresh();
    } catch {
      setError("Network error clearing conversation history.");
    } finally {
      setClearingHistory(false);
    }
  }

  async function handleDeleteAccount() {
    if (previewMode) {
      setConfirmDelete(false);
      router.push("/");
      return;
    }

    setDeleting(true);
    setError(null);
    try {
      const response = await fetch("/api/settings", {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Could not delete your data.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error deleting account.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h2 className="text-lg font-bold text-[#1E1740]">
          Profile, learning preferences &amp; transcript retention
        </h2>

        {error ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-2xl bg-[#D94A4A]/10 p-3.5 text-sm text-[#9B2C2C]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        {savedBanner ? (
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#EFEBF9] p-3.5 text-sm font-medium text-[#432C9E]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6B4CE6]" aria-hidden="true" />
            <span>
              {previewMode
                ? "Preferences updated in preview mode."
                : "Your preferences and privacy settings are saved."}
            </span>
          </div>
        ) : null}

        <form onSubmit={handleSave} className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="pref-name" className="block text-sm font-semibold text-[#1E1740]">
              Preferred name
            </label>
            <input
              id="pref-name"
              type="text"
              value={preferredName}
              onChange={(e) => setPreferredName(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="pref-exp" className="block text-sm font-semibold text-[#1E1740]">
              Explanation language
            </label>
            <select
              id="pref-exp"
              value={explanationLanguageCode}
              onChange={(e) =>
                setExplanationLanguageCode(e.target.value === "am" ? "am" : "en")
              }
              className="mt-1.5 w-full rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] px-3.5 py-2.5 text-sm"
            >
              <option value="am">Amharic (አማርኛ)</option>
              <option value="en">English</option>
            </select>
          </div>

          <div>
            <label htmlFor="pref-level" className="block text-sm font-semibold text-[#1E1740]">
              Comfort level
            </label>
            <select
              id="pref-level"
              value={proficiencyLevel}
              onChange={(e) =>
                setProficiencyLevel(e.target.value as ProficiencyLevel)
              }
              className="mt-1.5 w-full rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] px-3.5 py-2.5 text-sm"
            >
              {PROFICIENCY_LEVELS.map((lvl) => (
                <option key={lvl.value} value={lvl.value}>
                  {lvl.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pref-style" className="block text-sm font-semibold text-[#1E1740]">
              Learning style
            </label>
            <select
              id="pref-style"
              value={learningStyle}
              onChange={(e) => setLearningStyle(e.target.value as LearningStyle)}
              className="mt-1.5 w-full rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] px-3.5 py-2.5 text-sm"
            >
              {LEARNING_STYLES.map((style) => (
                <option key={style.value} value={style.value}>
                  {style.label}
                </option>
              ))}
            </select>
          </div>

          {/* Learning Goals Management */}
          <div className="sm:col-span-2">
            <p className="text-sm font-semibold text-[#1E1740]">Learning goals</p>
            <p className="mt-0.5 text-xs text-[#5C567A]">
              Choose the real-life situations you want Lingora to prioritize.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {LEARNING_GOALS.map((goal) => {
                const selected = learningGoals.includes(goal.value);
                return (
                  <button
                    key={goal.value}
                    type="button"
                    onClick={() => toggleGoal(goal.value)}
                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-[#6B4CE6] bg-[#6B4CE6] text-white"
                        : "border-[#DCD4F4] bg-[#FAF9FF] text-[#453E63] hover:bg-[#EFEBF9]"
                    }`}
                  >
                    {goal.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="retention-days"
              className="block text-sm font-semibold text-[#1E1740]"
            >
              Conversation transcript retention preference
            </label>
            <p className="mt-0.5 text-xs text-[#5C567A]">
              Choose how long transcripts remain stored unless you delete them sooner.
            </p>
            <select
              id="retention-days"
              value={retentionDays}
              onChange={(e) =>
                setRetentionDays(Number(e.target.value) as 7 | 30 | 90 | 365)
              }
              className="mt-2 w-full rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] px-3.5 py-2.5 text-sm sm:max-w-xs"
            >
              <option value={7}>7 days</option>
              <option value={30}>30 days</option>
              <option value={90}>90 days (Recommended)</option>
              <option value={365}>365 days</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save preferences"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Multilingual Architecture Separation: Target vs Interface vs Explanation */}
      <Card className="p-6">
        <div className="flex items-center gap-2.5">
          <Globe className="h-5 w-5 text-[#653AE4]" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[#1E1740]">
            Multilingual language tracks
          </h2>
        </div>
        <p className="mt-1 text-xs text-[#5C567A]">
          Lingora separates your target learning language, interface language, and
          explanation language so new tracks can expand cleanly.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#653AE4]">
              Target language to learn
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {targetTracks.map((lang) => {
                const isCurrent = lang.code === initialTargetLang;
                return (
                  <span
                    key={lang.code}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      lang.isLearningEnabled
                        ? isCurrent
                          ? "bg-[#653AE4] text-white"
                          : "bg-[#EFEBF9] text-[#432C9E]"
                        : "border border-[#E6E0F8] bg-white text-[#8E87AB]"
                    }`}
                  >
                    {lang.name} ({lang.nativeName})
                    {!lang.isLearningEnabled ? " · Coming soon" : ""}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#653AE4]">
              Interface language
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {INTERFACE_LANGUAGES.map((lang) => (
                <span
                  key={lang.code}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    lang.isEnabled
                      ? "bg-[#653AE4] text-white"
                      : "border border-[#E6E0F8] bg-white text-[#8E87AB]"
                  }`}
                >
                  {lang.name} ({lang.nativeName})
                  {!lang.isEnabled ? " · Planned" : ""}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Account Management & AI Transparency */}
      <Card tone="sand" className="p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-[#1E1740]">
              Account &amp; AI privacy transparency
            </h2>
            {accountEmail ? (
              <p className="mt-1 text-xs font-medium text-[#432C9E]">
                Signed-in email: <strong>{accountEmail}</strong>
              </p>
            ) : null}
          </div>

          <Link
            href="/auth/update-password"
            className="inline-flex items-center gap-2 rounded-full border border-[#DCD4F4] bg-white px-4 py-2 text-xs font-semibold text-[#1E1740] hover:bg-[#FAF9FF]"
          >
            <KeyRound className="h-3.5 w-3.5 text-[#653AE4]" aria-hidden="true" />
            Change password
          </Link>
        </div>

        <div className="mt-3 space-y-2 text-sm leading-relaxed text-[#453E63]">
          <p>
            <strong>Active AI provider:</strong> {aiProviderLabel} (
            <code className="rounded bg-white px-1.5 py-0.5 text-xs">{aiModel}</code>)
          </p>
          <p className="text-[#5C567A]">
            {isExternalCloudAi
              ? "Your conversation messages are sent to the configured cloud AI adapter over HTTPS solely to generate tutor replies and session reflections."
              : "Conversations are currently processed locally without sending transcripts to third-party cloud model APIs."}
          </p>
          <p className="text-[#5C567A]">
            <strong>Microphone privacy:</strong> Lingora never accesses your
            microphone unless you explicitly press the Speak button in Voice Mode, and
            never records or stores raw audio files on the server.
          </p>
        </div>
      </Card>

      {/* Clear Conversation History + Permanent Account Deletion */}
      <Card className="border-[#E8E2FA] p-6">
        <h2 className="text-lg font-bold text-[#1E1740]">
          Conversation history management
        </h2>
        <p className="mt-1 text-sm text-[#5C567A]">
          Clear all saved conversation transcripts and reflections while keeping your
          profile, learning goals, and vocabulary notebook intact.
        </p>

        {historyClearedBanner ? (
          <div className="mt-3 flex items-center gap-2 rounded-2xl bg-[#EFEBF9] p-3 text-xs font-semibold text-[#432C9E]">
            <CheckCircle2 className="h-4 w-4 text-[#653AE4]" aria-hidden="true" />
            Conversation history cleared.
          </div>
        ) : null}

        {!confirmClearHistory ? (
          <div className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmClearHistory(true)}
            >
              <Trash2 className="h-4 w-4 text-[#653AE4]" aria-hidden="true" />
              Clear conversation history
            </Button>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="danger"
              disabled={clearingHistory}
              onClick={handleClearHistory}
            >
              {clearingHistory ? "Clearing..." : "Confirm clear history"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirmClearHistory(false)}
            >
              Cancel
            </Button>
          </div>
        )}
      </Card>

      <Card className="border-[#D94A4A]/30 p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#D94A4A]" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-bold text-[#9B2C2C]">
              Delete my data &amp; account
            </h2>
            <p className="mt-1 text-sm text-[#5C567A]">
              Permanently remove your profile, learning preferences, conversation
              transcripts, reflections, vocabulary notebook, and progress records.
            </p>

            {!confirmDelete ? (
              <div className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="h-4 w-4 text-[#D94A4A]" aria-hidden="true" />
                  Delete all my Lingora data
                </Button>
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="danger"
                  disabled={deleting}
                  onClick={handleDeleteAccount}
                >
                  {deleting ? "Deleting..." : "Confirm permanent deletion"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
