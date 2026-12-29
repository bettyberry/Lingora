import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/env";

export function getConfiguredAdminEmails(): string[] {
  return (process.env.LINGORA_ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminUser(
  user: Pick<User, "email" | "app_metadata"> | null | undefined
): boolean {
  if (!user) return false;

  const role = user.app_metadata?.role;
  if (typeof role === "string" && role.toLowerCase() === "admin") {
    return true;
  }

  const email = user.email?.trim().toLowerCase();
  if (!email) return false;

  const allowedEmails = getConfiguredAdminEmails();
  return allowedEmails.includes(email);
}

export function canAccessAdmin(
  user: Pick<User, "email" | "app_metadata"> | null | undefined
): boolean {
  if (!isSupabaseConfigured()) {
    return true;
  }
  return isAdminUser(user);
}
