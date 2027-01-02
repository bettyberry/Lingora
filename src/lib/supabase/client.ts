import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

let cachedBrowserClient: SupabaseClient | null = null;

export function createBrowserSupabaseClient() {
  if (cachedBrowserClient) {
    return cachedBrowserClient;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (anonKey?.startsWith("sb_secret_")) {
    throw new Error(
      "Do not use an sb_secret_ key in NEXT_PUBLIC_SUPABASE_ANON_KEY. Paste your Publishable key (sb_publishable_...) into NEXT_PUBLIC_SUPABASE_ANON_KEY and move the secret key to SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  if (
    !url ||
    !anonKey ||
    url.includes("your-project-id") ||
    anonKey.includes("your-supabase-")
  ) {
    throw new Error(
      "Supabase Publishable key is not configured yet. Copy your Publishable key (sb_publishable_...) from Supabase API Keys into NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local and restart npm run dev."
    );
  }

  cachedBrowserClient = createBrowserClient(url, anonKey);
  return cachedBrowserClient;
}
