import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { Card } from "@/components/ui/card";
import { canAccessAdmin, getConfiguredAdminEmails } from "@/lib/auth/admin";
import {
  getAdminDashboardData,
  getPreviewAdminDashboardData,
} from "@/lib/data/admin-queries";
import {
  getProfileAndPreferences,
  resolveUserDisplayName,
} from "@/lib/data/queries";
import {
  getAiProviderConfig,
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from "@/lib/env";
import {
  createServiceRoleSupabaseClient,
  getAuthenticatedContext,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const aiConfig = getAiProviderConfig();

  if (!isSupabaseConfigured()) {
    return (
      <AdminDashboard
        initialData={getPreviewAdminDashboardData()}
        currentAdminId="preview-admin-1"
        adminName="Admin"
        adminEmail="betelhem@lingora.local"
        aiProviderLabel={aiConfig.label}
        adminEmailsCount={1}
      />
    );
  }

  const auth = await getAuthenticatedContext();
  if (!auth) {
    redirect("/auth/sign-in?next=/admin");
  }

  if (!canAccessAdmin(auth.user)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F4FF] p-6">
        <Card className="mx-auto max-w-lg p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFEBF9] text-[#653AE4]">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold text-[#1E1740]">
            Admin access required
          </h1>
          <p className="mt-2 text-sm text-[#5C567A]">
            Your account ({auth.user.email}) does not have admin privileges. Add
            your email to{" "}
            <code className="rounded bg-[#F6F4FF] px-1.5 py-0.5 text-xs">
              LINGORA_ADMIN_EMAILS
            </code>{" "}
            in{" "}
            <code className="rounded bg-[#F6F4FF] px-1.5 py-0.5 text-xs">
              .env.local
            </code>{" "}
            or set{" "}
            <code className="rounded bg-[#F6F4FF] px-1.5 py-0.5 text-xs">
              app_metadata.role = &quot;admin&quot;
            </code>{" "}
            in Supabase.
          </p>
          <div className="mt-5">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#653AE4] to-[#7B52EF] px-5 py-2.5 text-sm font-bold text-white"
            >
              Back to Home
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (!isServiceRoleConfigured()) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F4FF] p-6">
        <Card className="mx-auto max-w-lg p-8 text-center">
          <h1 className="text-xl font-extrabold text-[#1E1740]">
            Service role key required
          </h1>
          <p className="mt-2 text-sm text-[#5C567A]">
            Set{" "}
            <code className="rounded bg-[#F6F4FF] px-1.5 py-0.5 text-xs">
              SUPABASE_SERVICE_ROLE_KEY
            </code>{" "}
            in{" "}
            <code className="rounded bg-[#F6F4FF] px-1.5 py-0.5 text-xs">
              .env.local
            </code>{" "}
            and restart the server to load and manage all Supabase users.
          </p>
        </Card>
      </div>
    );
  }

  const configuredEmails = getConfiguredAdminEmails();
  const adminClient = createServiceRoleSupabaseClient();
  const [data, profileRes] = await Promise.all([
    getAdminDashboardData(adminClient, configuredEmails),
    getProfileAndPreferences(auth.supabase, auth.user.id),
  ]);

  const adminName = resolveUserDisplayName({
    profileName: profileRes.profile?.preferredName,
    metadataName: auth.user.user_metadata?.preferred_name,
    email: auth.user.email,
  });

  return (
    <AdminDashboard
      initialData={data}
      currentAdminId={auth.user.id}
      adminName={adminName}
      adminEmail={auth.user.email ?? ""}
      aiProviderLabel={aiConfig.label}
      adminEmailsCount={configuredEmails.length}
    />
  );
}
