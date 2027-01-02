"use client";

import { ArrowRight, Clock, MessageSquare, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { formatLevelLabel } from "@/lib/constants/catalog";
import type { Conversation } from "@/types/domain";

interface HistoryListProps {
  initialConversations: Conversation[];
  previewMode?: boolean;
}

export function HistoryList({
  initialConversations,
  previewMode = false,
}: HistoryListProps) {
  const [conversations, setConversations] = useState(initialConversations);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  useEffect(() => {
    setConversations(initialConversations);
  }, [initialConversations]);

  async function handleDelete(id: string) {
    if (previewMode) {
      setConversations((prev) => prev.filter((item) => item.id !== id));
      return;
    }

    setDeletingId(id);
    try {
      const response = await fetch(`/api/conversations/${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        setConversations((prev) => prev.filter((item) => item.id !== id));
      }
    } finally {
      setDeletingId(null);
    }
  }

  async function handleClearAll() {
    if (previewMode) {
      setConversations([]);
      setConfirmClearAll(false);
      return;
    }

    setClearingAll(true);
    try {
      const response = await fetch("/api/conversations", { method: "DELETE" });
      if (response.ok) {
        setConversations([]);
        setConfirmClearAll(false);
      }
    } finally {
      setClearingAll(false);
    }
  }

  if (conversations.length === 0) {
    return (
      <Card className="p-8 text-center">
        <p className="text-base font-bold text-[#1E1740]">
          Your conversation history is empty
        </p>
        <p className="mt-1.5 text-sm text-[#5C567A]">
          Once you start a conversation, your transcripts and reflections will appear
          here privately.
        </p>
        <div className="mt-5">
          <Link
            href="/practice"
            className="inline-flex items-center gap-2 rounded-full bg-[#6B4CE6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5A3BD4]"
          >
            Start your first conversation
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {!confirmClearAll ? (
          <button
            type="button"
            onClick={() => setConfirmClearAll(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8E2FA] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#5C567A] hover:border-[#D94A4A]/40 hover:text-[#D94A4A]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear all history
          </button>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#D94A4A]/30 bg-white px-3 py-1.5 text-xs sm:rounded-full sm:py-1">
            <span className="font-semibold text-[#9B2C2C]">
              Delete all {conversations.length} conversations?
            </span>
            <button
              type="button"
              disabled={clearingAll}
              onClick={handleClearAll}
              className="cursor-pointer font-bold text-[#D94A4A] hover:underline"
            >
              {clearingAll ? "Clearing..." : "Confirm"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearAll(false)}
              className="cursor-pointer text-[#5C567A] hover:underline"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {conversations.map((conv) => {
        const minutes = Math.max(1, Math.round(conv.durationSeconds / 60));
        const dateText = new Date(conv.updatedAt || conv.createdAt).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        });

        return (
          <Card key={conv.id} className="p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      conv.status === "completed"
                        ? "bg-[#EFEBF9] text-[#6B4CE6]"
                        : "bg-[#FFF4D6] text-[#9A6500]"
                    }`}
                  >
                    {conv.status === "completed" ? "Completed" : "In progress"}
                  </span>
                  <span className="text-xs text-[#5C567A]">
                    {formatLevelLabel(conv.difficultyLevel)} · {dateText}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-bold text-[#1E1740]">
                  {conv.title}
                </h3>
                <div className="mt-1.5 flex items-center gap-4 text-xs text-[#5C567A]">
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    {conv.messageCount} messages
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {minutes} min
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={previewMode ? `/practice/preview` : `/practice/${conv.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DCD4F4] bg-white px-4 py-2 text-xs font-semibold text-[#1E1740] hover:bg-[#EFEBF9]"
                >
                  {conv.status === "completed" ? "Open reflection" : "Resume"}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>

                <button
                  type="button"
                  onClick={() => handleDelete(conv.id)}
                  disabled={deletingId === conv.id}
                  aria-label={`Delete conversation ${conv.title}`}
                  className="inline-flex items-center justify-center rounded-full border border-[#E8E2FA] p-2 text-[#5C567A] hover:border-[#D94A4A]/40 hover:text-[#D94A4A] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
