# CortexOS — Locked Product Plan

> This document is the source of truth. It does not change without a deliberate architectural decision. New ideas go in the backlog, not in this plan.

---

## The Product

**CortexOS** is the single place for all your learning material.

Upload anything. AI organizes it, teaches it back to you through active recall, and makes sure you remember it for life.

**Tagline:** Understand any concept in 3 minutes. Remember it for life.

**The combination:** Notion (store) + Anki (practice) + ChatGPT (retrieve) + Google Drive (organize) — connected, from your own material.

---

## The Four Pillars

```
1. UPLOAD & STORE
   Upload any material: PDF, URL, text, YouTube transcript
   AI auto-organizes into subjects
   Everything searchable, in one place, forever

2. AI NOTES
   Every import gets structured AI notes automatically
   Summary, key concepts, examples, memory hooks
   Grounded in your exact source material

3. ACTIVE RECALL
   Game-like activities — not boring open questions
   4 activity types: MCQ, matching, fill-blank, true/false
   8-12 questions per session, immediate feedback
   SM-2 spaced repetition schedules reviews automatically

4. RETRIEVE (RAG)
   Ask AI any question, answered from YOUR material only
   No hallucination — grounded in what you uploaded
   Source citations: "from your Algorithms PDF, section 3"
   Search across all your imports full-text
```

---

## What's Built

| Feature                          | Status                     |
| -------------------------------- | -------------------------- |
| Auth (email + Google OAuth)      | ✅ Done                    |
| 3-step onboarding                | ✅ Done                    |
| Import pipeline (PDF, text, URL) | ✅ Done                    |
| AI roadmap generation            | ✅ Done                    |
| Active recall sessions (basic)   | ✅ Done — being overhauled |
| SM-2 spaced repetition           | ✅ Done                    |
| Dashboard                        | ✅ Done                    |
| Stripe Free/Pro                  | ✅ Done                    |
| CI/CD                            | ✅ Done                    |

---

## The Locked Build Plan

### Phase 1 — Recall Engine Overhaul

**Why first:** The recall session is the product. If it feels weak, nothing else matters.

Deliverables:

- 4 activity types with typed JSON schemas: `mcq`, `matching`, `fill_blank`, `true_false`
- 8-12 questions per session (not 4)
- Completely rewritten AI generation prompt — specific, contextual, varied
- Difficulty parameter: easy (6q, MCQ-heavy) / medium (9q, mixed) / hard (12q, open-heavy)
- Per-question immediate feedback with explanation
- Session results screen: score, correct count, per-question breakdown
- Updated SM-2 integration with difficulty-weighted scoring thresholds

**Does not include:** UI redesign, new pages, new routes.

---

### Phase 2 — AI Notes

**Why second:** Teaches users their material before they practice it. Closes the "did AI understand my content correctly?" trust gap.

Deliverables:

- `notes` table: `id, import_id, user_id, summary, key_concepts jsonb, examples jsonb, mnemonics jsonb, generated_at`
- Auto-generate notes when import completes processing
- Notes structured output schema (Zod-validated)
- Notes viewer: `/dashboard/import/[id]/notes`
- "Generate notes" action for existing imports without notes
- Notes linked from the import card and concept pages

---

### Phase 3 — RAG: Ask AI About Your Material

**Why third:** Most technically impressive differentiator. pgvector already enabled.

Deliverables:

- `import_chunks` table: chunks of imported content with vector embeddings
- Text chunking on import completion (500 token chunks, 50 token overlap)
- Embedding via embedding model (Groq or dedicated)
- Cosine similarity search using pgvector
- Chat interface: `/dashboard/chat`
- Per-subject chat: `/dashboard/subject/[id]/chat`
- Every answer includes source citation (which import, which section)
- AI answers ONLY from user's own content — never general knowledge

---

### Phase 3.5 — Cohere Embeddings for Semantic Chunk Retrieval

Replaces recency-based retrieval with semantic similarity search using Cohere embeddings.

---

### Phase 4 — Material Library + Search

**Why fourth:** Once users have notes, chat, and roadmaps, they need to organize and find them.

Deliverables:

- Full-text search using PostgreSQL `tsvector` on `imports.raw_content`
- Library page: `/dashboard/library`
- Filter by: subject, source type, date, status
- Import preview (first 500 chars)
- Import actions: view notes, generate roadmap, open chat, delete
- Subject management: rename, merge, delete subjects
- Breadcrumb navigation across all material

---

### Phase 5 — OS-Style UI

**Why last:** Beautiful UI on broken functionality is worse than ugly UI on working functionality.

Deliverables:

- Home screen (iPad-style widgets: streak, review queue, stats, up next)
- Explorer view (subjects as folders, roadmaps as files with PDF/URL/text icons)
- Roadmap tree view (concept nodes with mastery glow, prerequisite edges)
- Recall session game feel (progress bar, animations, score reveal)
- Difficulty selector on recall sessions
- Dark glassmorphism polish across all pages
- Landing page with real screenshots and copy
- Auth pages dark theme

---

## Rules

**Rule 1 — One phase at a time.**
Phase N+1 does not start until Phase N is committed, deployed, and verified in production.

**Rule 2 — No scope changes.**
New ideas go in a backlog document. Not in the current phase.

**Rule 3 — Commit every working feature.**
Working code is committed within 24 hours. No multi-day uncommitted sessions.

**Rule 4 — Test before commit.**
Every feature is manually tested against a real import in production.

**Rule 5 — UI is always last.**
No CSS changes, redesigns, or new mockups until Phase 5.

---

## Backlog (Post-Phase 5, Not Now)

- YouTube transcript import
- Email review reminders (Resend)
- Prerequisite graph in roadmap (concept_prerequisites junction table)
- Level test (comprehensive test across all concepts in a roadmap)
- Streak-based gamification (XP, achievements beyond what exists)
- Mobile app
- Sentry error monitoring
- PostHog analytics with named funnels
- AWS ECS migration
- API rate limiting with Upstash Redis
- Public API for third-party integrations
- Collaborative subjects (share a subject with a classmate)

---

## What Was in the Original Plan But Is Not Happening

These were in the original CORTEXOS-ORIGINAL-PLAN.md but are deferred or replaced:

| Original                | Status      | Reason                                                 |
| ----------------------- | ----------- | ------------------------------------------------------ |
| TanStack Query          | ❌ Not used | Server Components + Server Actions cover data fetching |
| Zustand stores          | ❌ Not used | No global client state needed yet                      |
| PostHog analytics       | 📋 Backlog  | Post-launch — no users to analyze yet                  |
| Sentry monitoring       | 📋 Backlog  | Post-launch                                            |
| Resend email            | 📋 Backlog  | Phase 5+                                               |
| Redis background queue  | ❌ Replaced | Synchronous processing sufficient for MVP              |
| AWS ECS migration       | 📋 Backlog  | Post-launch                                            |
| E2E tests (Playwright)  | 📋 Backlog  | After core features stabilize                          |
| Unit tests (Vitest)     | 📋 Backlog  | SM-2 domain service tested manually                    |
| ADR-002 through ADR-006 | 📋 Backlog  | Will write as features ship                            |
| OpenAI provider         | ❌ Replaced | Groq (free, fast, structured output support)           |
| Ollama local dev        | ❌ Replaced | Groq used for both dev and prod                        |
| PostgreSQL in Docker    | ❌ Replaced | Supabase manages PostgreSQL                            |
