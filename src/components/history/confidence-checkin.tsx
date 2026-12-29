"use client";

import { CheckCircle2, Smile } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { confidenceCheckInSchema } from "@/lib/validation/schemas";
import type { ConfidenceCheckIn } from "@/types/domain";

interface ConfidenceCheckinCardProps {
  initialHistory: ConfidenceCheckIn[];
  previewMode?: boolean;
}

const SCORE_LABELS: Record<number, string> = {
  1: "Still nervous",
  2: "Warming up",
  3: "Comfortable",
  4: "Confident",
  5: "Very natural",
};

export function ConfidenceCheckinCard({
  initialHistory,
  previewMode = false,
}: ConfidenceCheckinCardProps) {
  const [history, setHistory] = useState<ConfidenceCheckIn[]>(initialHistory);
  const [score, setScore] = useState<number>(initialHistory[0]?.score ?? 3);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedBanner(false);

    const parsed = confidenceCheckInSchema.safeParse({
      score,
      note: note.trim() || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please review your check-in.");
      return;
    }

    if (previewMode) {
      const entry: ConfidenceCheckIn = {
        score: parsed.data.score,
        note: parsed.data.note,
        recordedAt: new Date().toISOString(),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 10));
      setNote("");
      setSavedBanner(true);
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/progress/confidence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = (await response.json()) as {
        history?: ConfidenceCheckIn[];
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Unable to save check-in.");
        return;
      }
      if (data.history) {
        setHistory(data.history);
      }
      setNote("");
      setSavedBanner(true);
    } catch {
      setError("Network error saving confidence check-in.");
    } finally {
      setSaving(false);
    }
  }

  const latest = history[0] ?? null;

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#EFEBF9] text-[#653AE4]">
            <Smile className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#1E1740]">
              Confidence Self-Assessment
            </h2>
            <p className="text-xs text-[#5C567A]">
              How comfortable do you feel speaking right now?
            </p>
          </div>
        </div>

        {latest ? (
          <span className="rounded-full bg-[#EFEBF9] px-3 py-1 text-xs font-bold text-[#432C9E]">
            Latest: {latest.score}/5 · {SCORE_LABELS[latest.score] ?? "Growing"}
          </span>
        ) : null}
      </div>

      <form onSubmit={handleSave} className="mt-4 space-y-3">
        <div className="grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setScore(value)}
              className={`cursor-pointer rounded-2xl border px-2 py-2.5 text-center transition-colors ${
                score === value
                  ? "border-[#653AE4] bg-[#653AE4] text-white"
                  : "border-[#E6E0F8] bg-[#FAF9FF] text-[#1E1740] hover:bg-[#EFEBF9]"
              }`}
            >
              <span className="block text-sm font-extrabold">{value}</span>
              <span className="mt-0.5 block text-[10px] opacity-90">
                {SCORE_LABELS[value]}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
            placeholder="Optional note (e.g., felt calmer answering interview questions)"
            aria-label="Optional confidence reflection note"
            className="flex-1 rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] px-3.5 py-2 text-xs text-[#1E1740] placeholder:text-[#8E87AB]"
          />
          <Button type="submit" size="sm" disabled={saving}>
            {saving ? "Saving..." : "Record check-in"}
          </Button>
        </div>

        {error ? <p className="text-xs text-[#D94A4A]">{error}</p> : null}
        {savedBanner ? (
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#653AE4]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Check-in recorded!
          </p>
        ) : null}
      </form>
    </Card>
  );
}
