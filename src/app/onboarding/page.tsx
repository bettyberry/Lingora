import { redirect } from "next/navigation";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { getProfileAndPreferences } from "@/lib/data/queries";
import { getAiProviderConfig, isSupabaseConfigured } from "@/lib/env";
import { getAuthenticatedContext } from "@/lib/supabase/server";

export default async function OnboardingPage() {
  if (!isSupabaseConfigured()) {
    redirect("/");
  }

  const auth = await getAuthenticatedContext();
  if (!auth) {
    redirect("/auth/sign-in?next=/onboarding");
  }

  const { profile } = await getProfileAndPreferences(auth.supabase, auth.user.id);
  const ai = getAiProviderConfig();

  return (
    <OnboardingWizard
      initialName={profile?.preferredName}
      aiProviderLabel={ai.label}
      isExternalCloudAi={ai.isExternalCloud}
    />
  );
}
