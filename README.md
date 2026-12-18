# Lingora

**Find your voice. One conversation at a time.**

Lingora is an AI-powered language-learning platform designed to help learners build speaking confidence through calm, private, judgment-free conversations—initially tailored for learners in Ethiopia practising English with Amharic or English explanations, and architected to expand across languages.

## Tech Stack

- **Frontend & API:** Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide React, React Hook Form, Zod
- **Database & Auth:** Supabase PostgreSQL, Supabase Auth, Row Level Security (RLS)
- **AI Layer:** Provider-independent adapter (`src/lib/ai/`) supporting local Ollama, any OpenAI-compatible API, and a built-in guided practice engine (`demo-local`) for local development without secrets
- **Testing:** Vitest, TypeScript (`tsc --noEmit`), ESLint

## Environment Setup

Copy `.env.example` to `.env.local` and configure:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
# Optional: only required for deleting auth.users rows server-side
SUPABASE_SERVICE_ROLE_KEY=

# AI Provider: "demo-local" | "ollama" | "openai-compatible"
LINGORA_AI_PROVIDER=demo-local
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=llama3.2
AI_API_BASE_URL=https://api.openai.com/v1
AI_API_KEY=
AI_MODEL=gpt-4o-mini
```

## Database Migrations

Run the SQL migrations in `supabase/migrations/` in order inside your Supabase SQL Editor (or Supabase CLI):

1. `supabase/migrations/0001_lingora_schema.sql` — Creates normalized UUID tables (`languages`, `profiles`, `learning_preferences`, `ai_personas`, `scenarios`, `conversations`, `messages`, `assessments`, `vocabulary`, `user_vocabulary`, `daily_progress`), triggers, indexes, and strict Row Level Security policies.
2. `supabase/migrations/0002_seed_catalog.sql` — Seeds initial learning/explanation languages, 3 warm AI personas (`Selam`, `Daniel`, `Hana`), and 7 real-life practice scenarios.

## Development & Verification

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run dev
```
