import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getProfileAndPreferences } from "@/lib/data/queries";
import { getPreviewProfileAndPreferences } from "@/lib/data/preview-data";
import { getAiProviderConfig, isSupabaseConfigured } from "@/lib/env";
import { getAuthenticatedContext } from "@/lib/supabase/server";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const aiConfig = getAiProviderConfig();

  if (!isSupabaseConfigured()) {
    const { profile } = getPreviewProfileAndPreferences();
    return (
      <AppShell preferredName={profile.preferredName} aiProviderLabel={aiConfig.label}>
        
        {children}
      </AppShell>
    );
  }

  const auth = await getAuthenticatedContext();
  if (!auth) {
    redirect("/auth/sign-in");
  }

  const { profile } = await getProfileAndPreferences(auth.supabase, auth.user.id);

  return (
    <AppShell preferredName={profile?.preferredName} aiProviderLabel={aiConfig.label}>
      {children}
    </AppShell>
  );
}
