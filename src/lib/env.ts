export type ConfiguredAiProvider = "ollama" | "openai-compatible" | "demo-local";

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      key &&
      !url.includes("your-project-id") &&
      !key.includes("your-supabase-") &&
      !key.startsWith("sb_secret_")
  );
}

export function isServiceRoleConfigured(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

export function getAiProviderConfig(): {
  provider: ConfiguredAiProvider;
  label: string;
  model: string;
  isExternalCloud: boolean;
} {
  const raw = process.env.LINGORA_AI_PROVIDER?.trim().toLowerCase();

  if (raw === "ollama") {
    const model = process.env.OLLAMA_MODEL?.trim() || "llama3.2";
    return {
      provider: "ollama",
      label: "Ollama (Local Open-Source Model)",
      model,
      isExternalCloud: false,
    };
  }

  if (raw === "openai-compatible" && process.env.AI_API_KEY?.trim()) {
    const model = process.env.AI_MODEL?.trim() || "gpt-4o-mini";
    return {
      provider: "openai-compatible",
      label: "Cloud AI Adapter (OpenAI-Compatible)",
      model,
      isExternalCloud: true,
    };
  }

  return {
    provider: "demo-local",
    label: "Lingora Guided Practice Engine (Built-in Local Coach)",
    model: "lingora-guided-v1",
    isExternalCloud: false,
  };
}
