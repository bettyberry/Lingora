import { redirect } from "next/navigation";
import { ScenarioBrowser } from "@/components/practice/scenario-browser";
import { DEFAULT_SCENARIOS } from "@/lib/constants/catalog";
import { getPreviewProfileAndPreferences } from "@/lib/data/preview-data";
import {
  getProfileAndPreferences,
  getScenariosCatalog,
} from "@/lib/data/queries";
import { isSupabaseConfigured } from "@/lib/env";
import { getAuthenticatedContext } from "@/lib/supabase/server";

export default async function PracticeIndexPage() {
  let preferences = getPreviewProfileAndPreferences().preferences;
  let scenarios = [...DEFAULT_SCENARIOS];

  if (isSupabaseConfigured()) {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      redirect("/auth/sign-in");
    }

    const [{ preferences: dbPrefs }, dbScenarios] = await Promise.all([
      getProfileAndPreferences(auth.supabase, auth.user.id),
      getScenariosCatalog(auth.supabase, "en"),
    ]);
    if (dbPrefs) {
      preferences = dbPrefs;
    }
    scenarios = dbScenarios;
  }

  const previewMode = !isSupabaseConfigured();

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
