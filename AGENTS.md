# CortexOS — Agent Rules

## What This Project Is

CortexOS is a Next.js 16 SaaS that turns any uploaded material (PDF, URL, text) into a structured learning experience through AI-generated roadmaps, active recall sessions, spaced repetition, and RAG-powered chat over the user's own content.

**The product promise:** Understand any concept in 3 minutes. Remember it for life.

---

## Non-Negotiable Rules

### 1. Read Next.js docs before writing App Router code

This is Next.js 16 with App Router. APIs differ from Pages Router and from older App Router versions. Before writing route handlers, layouts, or server actions:

```
node_modules/next/dist/docs/
```

Pay attention to:

- `searchParams` is now `Promise<{}>` in page props — always `await` it
- Server Actions use `"use server"` directive — never mix with client code
- `cookies()` and `headers()` are async in Next.js 15+
- `params` in dynamic routes is `Promise<{ id: string }>`

### 2. TypeScript strict mode is enforced

The following flags are active:

- `strict: true`
- `noUncheckedIndexedAccess`
- `noImplicitOverride`
- `noPropertyAccessFromIndexSignature` → use `process.env["KEY"]` not `process.env.KEY`

TypeScript errors are blocking. Do not use `any`, do not use `// @ts-ignore`.

### 3. Architecture layers — never cross them

```
app/          → presentation only. No DB calls. No AI calls.
server/actions/ → entry points. Validate input. Call services. Return results.
server/services/ → business logic. Orchestrate domain + infrastructure.
domain/services/ → pure logic. Zero imports from Next.js, Drizzle, or AI.
lib/          → infrastructure wrappers. One concern per file.
```

Business logic never lives in `app/`. Database calls never live in `domain/`. If you're unsure, the answer is `server/services/`.

### 4. Every Server Action follows this pattern

```typescript
"use server";
import { createClient } from "@/lib/auth/server";

export async function myAction(input: InputType): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Unauthorized" };

  // validate with Zod
  // call service
  // return typed result
}
```

Never redirect on error from a Server Action. Return `{ success: false, error: string }` instead.

### 5. All AI outputs are validated with Zod

Never trust raw AI output. Every `generateObject()` call uses a Zod schema. Every schema lives in `src/lib/ai/schemas.ts`. Never inline schemas in action files.

### 6. Database access patterns

- Use Drizzle ORM — never raw SQL strings
- Always verify ownership: `and(eq(table.id, id), eq(table.userId, user.id))`
- Batch inserts in one query — never loop with individual inserts
- Use `.onConflictDoNothing()` for upsert-style inserts where appropriate
- All timestamps use `{ withTimezone: true }`

### 7. Error handling

- Try/catch everything that touches external services (AI, DB, Storage)
- Set status to `'failed'` in DB before throwing — never leave rows in `'processing'` limbo
- Log errors server-side but never expose raw error messages to client
- Non-fatal errors (e.g. analytics, secondary DB writes) should never block the main flow

### 8. Never touch these without explicit instruction

- `src/lib/db/schema/` — schema changes require a migration
- `.env.local` — never read, never modify
- `src/lib/auth/` — auth logic is settled
- Any file in `src/app/(auth)/` — auth pages are done
- `drizzle.config.ts` — config is correct

### 9. Naming conventions

- Tables: plural snake_case → `knowledge_states`
- Columns: snake_case → `created_at`, `user_id`
- TypeScript types: PascalCase singular → `KnowledgeState`
- Drizzle table objects: camelCase + Table suffix → `knowledgeStatesTable`
- Server Actions: verb + noun → `generateRoadmap`, `submitRecallSession`
- Files: kebab-case → `recall-sessions.ts`, `knowledge-states.ts`

### 10. Do not add dependencies without instruction

Every new package must be approved before installation. Do not install anything not explicitly requested.

---

## Current AI Provider

**Groq** is used for both development and production.

```typescript
// src/lib/ai/index.ts
import { createGroq } from "@ai-sdk/groq";
const groq = createGroq({ apiKey: process.env["GROQ_API_KEY"] });
export const geminiFlash = groq("llama-3.3-70b-versatile", { structuredOutputs: false });
```

Model: `llama-3.3-70b-versatile` with `structuredOutputs: false` (required for Groq compatibility with `generateObject`).

---

## Embedding Provider

**Cohere** is used for text embeddings (RAG chunk indexing and search).

- Package: `@ai-sdk/cohere`
- Model: `embed-multilingual-v3.0`
- Dimensions: 1024
- Env var: `COHERE_API_KEY` (server-only)
- Used in: `src/lib/ai/embeddings.ts`

---

## Environment Variables

All env vars use bracket notation: `process.env["VAR_NAME"]`

Key variables:

- `DATABASE_URL` — Supabase PostgreSQL connection pooler (port 6543)
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon key (public)
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role (server-only)
- `GROQ_API_KEY` — Groq API key (server-only)
- `STRIPE_SECRET_KEY` — Stripe secret (server-only)
- `STRIPE_WEBHOOK_SECRET` — Stripe webhook signing secret
- `STRIPE_PRO_PRICE_ID` — Pro plan price ID
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` — Stripe publishable key (public)
- `NEXT_PUBLIC_APP_URL` — App base URL

---

## What's Built

- Auth (email + Google OAuth via Supabase SSR)
- Onboarding (3-step flow with Zod validation)
- Import pipeline (PDF/text/URL → extract → store)
- AI roadmap generation (Groq → structured output → concepts)
- Active recall sessions (basic — being overhauled)
- SM-2 spaced repetition (pure domain service)
- Dashboard (stats, roadmaps, streak, achievements)
- Stripe subscriptions (Free/Pro with feature gates)

## What's Being Built (in order)

1. Recall engine overhaul — 4 activity types, 8-12 questions, game-like
2. AI Notes — structured notes auto-generated per import
3. RAG chat — ask AI questions from your own content (pgvector ready)
4. Material library — search, organize, manage all imports
5. OS-style UI — iPad home screen metaphor, Explorer, roadmap tree
