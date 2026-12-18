import { redirect } from "next/navigation";
import { PrivacySettingsForm } from "@/components/settings/privacy-settings-form";
import { getPreviewProfileAndPreferences } from "@/lib/data/preview-data";
import { getProfileAndPreferences } from "@/lib/data/queries";
import { getAiProviderConfig, isSupabaseConfigured } from "@/lib/env";
import { getAuthenticatedContext } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const preview = getPreviewProfileAndPreferences();
  let profile = preview.profile;
  let preferences = preview.preferences;
  const ai = getAiProviderConfig();

  if (isSupabaseConfigured()) {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      redirect("/auth/sign-in");
    }

    const { profile: dbProfile, preferences: dbPrefs } =
      await getProfileAndPreferences(auth.supabase, auth.user.id);
    if (dbProfile) {
      profile = dbProfile;
    }
    if (dbPrefs) {
      preferences = dbPrefs;
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1E1740] sm:text-3xl">
          Privacy &amp; Settings
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#5C567A]">
          Control your learning preferences, transcript retention, AI transparency
          details, and personal data deletion.
        </p>
      </div>

      <PrivacySettingsForm
        initialName={profile?.preferredName ?? ""}
        initialRetentionDays={profile?.transcriptRetentionDays ?? 90}
        initialExplanationLang={
          preferences?.explanationLanguageCode === "am" ? "am" : "en"
        }
        initialLevel={preferences?.proficiencyLevel ?? "beginner"}
        initialStyle={preferences?.learningStyle ?? "gentle_conversation"}
        aiProviderLabel={ai.label}
        aiModel={ai.model}
        isExternalCloudAi={ai.isExternalCloud}
      />
    </div>
  );
}
