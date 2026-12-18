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
  let accountEmail = "alex.preview@lingora.local";
  const previewMode = !isSupabaseConfigured();
  const ai = getAiProviderConfig();

  if (!previewMode) {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      redirect("/auth/sign-in");
    }

    accountEmail = auth.user.email ?? "";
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
          Profile, Languages &amp; Privacy
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#5C567A]">
          Manage your learning profile, goals, language preferences, transcript
          retention, conversation history, and account settings.
        </p>
      </div>

      <PrivacySettingsForm
        initialName={profile?.preferredName ?? ""}
        initialRetentionDays={profile?.transcriptRetentionDays ?? 90}
        initialExplanationLang={
          preferences?.explanationLanguageCode === "am" ? "am" : "en"
        }
        initialTargetLang={preferences?.targetLanguageCode ?? "en"}
        initialLevel={preferences?.proficiencyLevel ?? "beginner"}
        initialStyle={preferences?.learningStyle ?? "gentle_conversation"}
        initialGoals={preferences?.learningGoals ?? ["everyday_communication"]}
        accountEmail={accountEmail}
        aiProviderLabel={ai.label}
        aiModel={ai.model}
        isExternalCloudAi={ai.isExternalCloud}
        previewMode={previewMode}
      />
    </div>
  );
}
