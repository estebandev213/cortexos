# ADR-0002: Product Architecture and Provider Decisions

- **Date:** 2026-06-07
- **Status:** Accepted
- **Deciders:** Esteban Villagarcia

## Context

Since ADR-0001, several architectural decisions were made during
development that deviate from the original plan or require
documentation.

## Decisions

### 1. AI Provider: Groq over OpenAI/Gemini/Ollama

**Decision:** Use Groq (llama-3.3-70b-versatile) for both
development and production.

**Rationale:**

- Gemini free tier quota limits caused silent failures in production
- Ollama local dev was slow and inaccurate for structured output
- Groq provides generous free tier, fast inference, and reliable
  structured output support via Vercel AI SDK
- Provider-agnostic architecture via Vercel AI SDK means switching
  later requires changing one file (src/lib/ai/index.ts)

**Consequence:** GROQ_API_KEY required in all environments.
No local model dependency.

### 2. Database: Supabase-managed PostgreSQL over Docker

**Decision:** PostgreSQL is managed by Supabase in all environments
(development and production). Docker Compose runs Redis only.

**Rationale:**

- Solo developer — two-environment complexity costs more than it saves
- Supabase Auth and Supabase DB deeply integrated — same platform
  eliminates auth/DB sync complexity
- Visual table editor accelerates development feedback loop
- Connection pooler (port 6543) required for Drizzle Kit — documented
  in .env.example

**Consequence:** DATABASE_URL must use Supabase connection pooler
(port 6543), not direct connection (port 5432).

### 3. State Management: Server Components over Client State Libraries

**Decision:** TanStack Query and Zustand are not used.
All data fetching via React Server Components and Server Actions.

**Rationale:**

- Next.js 16 App Router Server Components cover the majority of
  data fetching patterns without client-side state management
- Server Actions replace most mutation patterns that would require
  TanStack Query
- Adding TanStack Query + Zustand adds ~50KB bundle and significant
  complexity for marginal benefit at this product stage
- Can be introduced if real-time features or complex optimistic UI
  are required post-launch

**Consequence:** No global client state. Component-local useState
for interactive UI. Server Actions for mutations.

### 4. Import Processing: Synchronous over Queue-Based

**Decision:** Import processing is synchronous within Server Actions,
not queued via Redis.

**Rationale:**

- Queue-based processing (Bull, Upstash QStash) adds operational
  complexity and cost before product-market fit is established
- Current import sizes (PDFs under 10MB) process within Vercel's
  60-second function timeout
- Status field (pending → processing → completed → failed) provides
  visibility without a queue
- Migration to async queue is straightforward when needed — the
  status tracking pattern is already queue-compatible

**Consequence:** Large PDFs (>50 pages) may hit timeout limits.
Acceptable for MVP. Revisit post-launch.

### 5. pgvector: Enabled from Day One

**Decision:** pgvector extension enabled in Supabase PostgreSQL
during initial setup (Phase 0).

**Rationale:**

- RAG (retrieval-augmented generation) over user content is a core
  planned feature (Phase 3)
- Enabling pgvector post-data requires reindexing — enabling early
  costs nothing
- import_chunks table with vector embeddings is the planned schema
  for Phase 3

**Consequence:** pgvector available for Phase 3 RAG implementation
without migration risk.

### 6. Product Vision: Four Pillars (Revised from Original)

**Decision:** CortexOS is redefined as a four-pillar product:
Store → Learn → Practice → Retrieve.

**Original scope:** Upload material → AI roadmap → recall →
spaced repetition.

**Revised scope:**

- Pillar 1: Upload and organize all learning material (library)
- Pillar 2: AI-generated structured notes per import
- Pillar 3: Active recall with varied, game-like activities
- Pillar 4: RAG chat — ask AI questions from your own content

**Rationale:** The original scope is a subset of the revised scope.
The four pillars represent the genuine competitive differentiation
versus Notion, Anki, ChatGPT, and Google Drive individually.
Each pillar is independently shippable.

**Consequence:** Build order: Phase 1 (recall overhaul) →
Phase 2 (AI notes) → Phase 3 (RAG) → Phase 4 (library) →
Phase 5 (OS UI).

## Rejected Alternatives

- **Vercel Postgres over Supabase:** Rejected — Supabase Auth
  integration, Storage, and visual tooling provide more value
  than marginal latency improvement.
- **Streaming roadmap generation:** Deferred — generateObject()
  does not support streaming. generateText() with manual parsing
  is fragile. Revisit when Groq supports streaming structured output.
- **Background jobs with Inngest/QStash:** Deferred — synchronous
  processing sufficient for MVP import sizes.
