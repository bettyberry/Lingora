"use client";

import { ArrowRight, Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

interface StartScenarioButtonProps {
  scenarioSlug: string;
  label?: string;
  variant?: "primary" | "secondary" | "outline";
  size?: "sm" | "md" | "lg";
  iconOnly?: boolean;
  previewMode?: boolean;
  className?: string;
}

export function StartScenarioButton({
  scenarioSlug,
  label = "Start conversation",
  variant = "primary",
  size = "md",
  iconOnly = false,
  previewMode = false,
  className = "",
}: StartScenarioButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart() {
    if (previewMode) {
      router.push(`/practice/preview-${scenarioSlug}`);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenarioSlug }),
      });

      const data = (await response.json()) as {
        conversationId?: string;
        error?: string;
      };

      if (!response.ok || !data.conversationId) {
        setError(data.error ?? "Unable to start conversation.");
        return;
      }

      router.push(`/practice/${data.conversationId}`);
    } catch {
      setError("Network error starting conversation.");
    } finally {
      setLoading(false);
    }
  }

  if (iconOnly) {
    return (
      <div>
        <button
          type="button"
          onClick={handleStart}
          disabled={loading}
          aria-label={label}
          className={`flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-r from-[#6B4CE6] to-[#7D5FF0] text-white shadow-[0_6px_18px_rgba(107,76,230,0.3)] transition-transform hover:scale-105 disabled:opacity-55 cursor-pointer ${className}`}
        >
          <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
        </button>
        {error ? <p className="mt-1.5 text-xs text-[#D94A4A]">{error}</p> : null}
      </div>
    );
  }

  return (
    <div>
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={handleStart}
        disabled={loading}
        className={className}
      >
        {loading ? "Preparing space..." : label}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Button>
      {error ? <p className="mt-1.5 text-xs text-[#D94A4A]">{error}</p> : null}
    </div>
  );
}
