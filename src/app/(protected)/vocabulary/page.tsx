import { redirect } from "next/navigation";
import { VocabularyManager } from "@/components/vocabulary/vocabulary-manager";
import {
  getPreviewProfileAndPreferences,
  getPreviewVocabularyEntries,
} from "@/lib/data/preview-data";
import {
  getProfileAndPreferences,
  getUserVocabularyEntries,
} from "@/lib/data/queries";
import { isSupabaseConfigured } from "@/lib/env";
import { getAuthenticatedContext } from "@/lib/supabase/server";

export default async function VocabularyPage() {
  let preferences = getPreviewProfileAndPreferences().preferences;
  let entries = getPreviewVocabularyEntries();

  if (isSupabaseConfigured()) {
    const auth = await getAuthenticatedContext();
    if (!auth) {
      redirect("/auth/sign-in");
    }

    const [{ preferences: dbPrefs }, dbEntries] = await Promise.all([
      getProfileAndPreferences(auth.supabase, auth.user.id),
      getUserVocabularyEntries(auth.supabase, auth.user.id),
    ]);
    if (dbPrefs) {
      preferences = dbPrefs;
    }
    entries = dbEntries;
  }

  const previewMode = !isSupabaseConfigured();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1E1740] sm:text-3xl">
          Your vocabulary notebook
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#5C567A]">
          Save words and natural expressions from your conversations, review
          definitions with examples, and mark phrases as learned at your own pace.
        </p>
      </div>

      <VocabularyManager
        initialEntries={entries}
        explanationLanguageCode={preferences?.explanationLanguageCode ?? "en"}
        previewMode={previewMode}
      />
    </div>
  );
}
