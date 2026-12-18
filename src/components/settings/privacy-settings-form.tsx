"use client";

import { AlertCircle, CheckCircle2, ShieldAlert, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LEARNING_STYLES, PROFICIENCY_LEVELS } from "@/lib/constants/catalog";
import type { LearningStyle, ProficiencyLevel } from "@/types/domain";

interface PrivacySettingsFormProps {
  initialName: string;
  initialRetentionDays: 7 | 30 | 90 | 365;
  initialExplanationLang: "am" | "en";
  initialLevel: ProficiencyLevel;
  initialStyle: LearningStyle;
  aiProviderLabel: string;
  aiModel: string;
  isExternalCloudAi: boolean;
}

export function PrivacySettingsForm({
  initialName,
  initialRetentionDays,
  initialExplanationLang,
  initialLevel,
  initialStyle,
  aiProviderLabel,
  aiModel,
  isExternalCloudAi,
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

  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    setError(null);

    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferredName,
          transcriptRetentionDays: retentionDays,
          explanationLanguageCode,
          proficiencyLevel,
          learningStyle,
        }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Unable to save settings.");
        return;
      }

      setSavedBanner(true);
      router.refresh();
    } catch {
      setError("Network error updating settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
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
          Learning preferences &amp; transcript retention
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
            <span>Your preferences and privacy settings are saved.</span>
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

      <Card tone="sand" className="p-6">
        <h2 className="text-lg font-bold text-[#1E1740]">
          AI provider &amp; privacy transparency
        </h2>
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
            <strong>Microphone &amp; camera privacy:</strong> Lingora does not record or
            store raw audio or video by default, and never requests microphone or
            camera permission in text conversation mode.
          </p>
        </div>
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
