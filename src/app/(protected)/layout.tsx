import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { canAccessAdmin } from "@/lib/auth/admin";
import { getProfileAndPreferences, resolveUserDisplayName } from "@/lib/data/queries";
import { getPreviewProfileAndPreferences } from "@/lib/data/preview-data";
import { getAiProviderConfig, isSupabaseConfigured } from "@/lib/env";
import { getAuthenticatedContext } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const aiConfig = getAiProviderConfig();

  if (!isSupabaseConfigured()) {
    const { profile } = getPreviewProfileAndPreferences();
    return (
      <AppShell
        preferredName={profile.preferredName}
        accountEmail="alex.preview@lingora.local"
        aiProviderLabel={aiConfig.label}
        isAdmin
      >
        {children}
      </AppShell>
    );
  }

  const auth = await getAuthenticatedContext();
  if (!auth) {
    redirect("/auth/sign-in");
  }

  const { profile } = await getProfileAndPreferences(auth.supabase, auth.user.id);
  const displayName = resolveUserDisplayName({
    profileName: profile?.preferredName,
    metadataName: auth.user.user_metadata?.preferred_name,
    email: auth.user.email,
  });

  return (
    <AppShell
      preferredName={displayName}
      accountEmail={auth.user.email ?? ""}
      aiProviderLabel={aiConfig.label}
      isAdmin={canAccessAdmin(auth.user)}
    >
      {children}
    </AppShell>
  );
}
