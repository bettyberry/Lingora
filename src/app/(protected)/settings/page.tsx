import { redirect } from "next/navigation";
import { ProfileSettingsView } from "@/components/settings/profile-settings-view";
import { getPreviewProfileAndPreferences } from "@/lib/data/preview-data";
import { getProfileAndPreferences, resolveUserDisplayName } from "@/lib/data/queries";
import { getAiProviderConfig, isSupabaseConfigured } from "@/lib/env";
import { getAuthenticatedContext } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const preview = getPreviewProfileAndPreferences();
  let profile = preview.profile;
  let preferences = preview.preferences;
  let accountEmail = "alex.preview@lingora.local";
  const previewMode = !isSupabaseConfigured();
  const ai = getAiProviderConfig();

  let displayName = resolveUserDisplayName({
    profileName: profile.preferredName,
  });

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
    displayName = resolveUserDisplayName({
      profileName: dbProfile?.preferredName,
      metadataName: auth.user.user_metadata?.preferred_name,
      email: auth.user.email,
    });
  }

  return (
    <ProfileSettingsView
      initialName={displayName}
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
  );
}
