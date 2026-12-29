import { NextResponse } from "next/server";
import { getConfiguredAdminEmails, isAdminUser } from "@/lib/auth/admin";
import {
  getAdminDashboardData,
  getPreviewAdminDashboardData,
} from "@/lib/data/admin-queries";
import { isServiceRoleConfigured, isSupabaseConfigured } from "@/lib/env";
import {
  createServiceRoleSupabaseClient,
  getAuthenticatedContext,
} from "@/lib/supabase/server";

export async function GET() {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(getPreviewAdminDashboardData());
    }

    const auth = await getAuthenticatedContext();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isAdminUser(auth.user)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!isServiceRoleConfigured()) {
      return NextResponse.json(
        {
          error:
            "SUPABASE_SERVICE_ROLE_KEY is required for admin user management.",
        },
        { status: 503 }
      );
    }

    const adminClient = createServiceRoleSupabaseClient();
    const data = await getAdminDashboardData(
      adminClient,
      getConfiguredAdminEmails()
    );
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Unable to load admin dashboard data." },
      { status: 500 }
    );
  }
}
