import { ArrowRight, Clock, MessageSquare } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ScenarioBrowser } from "@/components/practice/scenario-browser";
import { Card } from "@/components/ui/card";
import { DEFAULT_SCENARIOS, formatLevelLabel } from "@/lib/constants/catalog";
import {
  getPreviewConversations,
  getPreviewProfileAndPreferences,
} from "@/lib/data/preview-data";
import {
  getProfileAndPreferences,
  getRecentConversations,
  getScenariosCatalog,
} from "@/lib/data/queries";
import { isSupabaseConfigured } from "@/lib/env";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import type { Conversation } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function PracticeIndexPage() {
  let preferences = getPreviewProfileAndPreferences().preferences;
  let scenarios = [...DEFAULT_SCENARIOS];
  let recentConversations: Conversation[] = getPreviewConversations().slice(0, 4);
  const previewMode = !isSupabaseConfigured();

  if (!previewMode) {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      redirect("/auth/sign-in");
    }

    const [{ preferences: dbPrefs }, dbScenarios, dbConversations] =
      await Promise.all([
        getProfileAndPreferences(auth.supabase, auth.user.id),
        getScenariosCatalog(auth.supabase, "en"),
        getRecentConversations(auth.supabase, auth.user.id, 4),
      ]);
    if (dbPrefs) {
      preferences = dbPrefs;
    }
    scenarios = dbScenarios;
    recentConversations = dbConversations;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1E1740] sm:text-3xl">
          Choose a conversation scenario
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#5C567A]">
          Every scenario is a private, unhurried space to practise speaking. You can
          ask for explanations anytime or end the conversation whenever you want.
        </p>
      </div>

      {recentConversations.length > 0 ? (
        <section aria-label="Previous chats" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[#1E1740]">
              Your previous chats
            </h2>
            <Link
              href="/history"
              className="text-xs font-semibold text-[#653AE4] hover:underline"
            >
              View all history →
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recentConversations.map((conv) => {
              const dateText = new Date(
                conv.updatedAt || conv.createdAt
              ).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              });
              const href = previewMode
                ? `/practice/preview-${conv.scenario?.slug ?? "introducing-yourself"}`
                : `/practice/${conv.id}`;

              return (
                <Link
                  key={conv.id}
                  href={href}
                  className="group block focus-visible:outline-none"
                >
                  <Card className="flex h-full flex-col justify-between p-4 transition-all hover:-translate-y-0.5 hover:border-[#CFC3F5] hover:shadow-[0_10px_24px_rgba(101,58,228,0.1)]">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            conv.status === "completed"
                              ? "bg-[#EFEBF9] text-[#432C9E]"
                              : "bg-[#FFF4D6] text-[#9A6500]"
                          }`}
                        >
                          {conv.status === "completed" ? "Completed" : "In progress"}
                        </span>
                        <span className="text-[11px] text-[#8E87AB]">
                          {dateText}
                        </span>
                      </div>

                      <h3 className="mt-2 line-clamp-1 text-sm font-extrabold text-[#1E1740]">
                        {conv.title}
                      </h3>

                      <div className="mt-1.5 flex items-center gap-3 text-[11px] text-[#5C567A]">
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" aria-hidden="true" />
                          {conv.messageCount} msgs
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {formatLevelLabel(conv.difficultyLevel)}
                        </span>
                      </div>
                    </div>

                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#653AE4] group-hover:underline">
                      {conv.status === "completed" ? "Open chat" : "Resume chat"}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      <ScenarioBrowser
        scenarios={scenarios}
        defaultLevel={preferences?.proficiencyLevel ?? "beginner"}
        defaultExplanationLang={
          preferences?.explanationLanguageCode === "am" ? "am" : "en"
        }
        previewMode={previewMode}
      />
    </div>
  );
}
