<p align="center">
  <img src="public/logo.png" alt="CortexOS Logo" width="120" />
</p>

# CortexOS

> The single place for all your learning material. Upload anything — AI organizes it, teaches it back to you, and makes sure you remember it.

**Understand any concept in 3 minutes. Remember it for life.**

CortexOS is the combination of Notion (store), Anki (practice), ChatGPT (retrieve), and Google Drive (organize) — fully connected, built entirely around your own material.

---

## What It Does

| Step         | What happens                                                  |
| ------------ | ------------------------------------------------------------- |
| **Upload**   | Any material — PDF, URL, text, or video                       |
| **Learn**    | AI generates structured notes and a concept roadmap           |
| **Practice** | Active recall sessions — varied, game-like, science-based     |
| **Retrieve** | Chat with your material; search anything you've ever uploaded |

The key differentiator: **everything is built from your own material.** Not generic content. Not pre-made flashcards. Your textbook. Your professor's slides. Your saved articles.

---

## Tech Stack

| Layer         | Technology                           | Rationale                               |
| ------------- | ------------------------------------ | --------------------------------------- |
| Framework     | Next.js 16 (App Router)              | Server Actions, RSC, streaming          |
| Language      | TypeScript (strict)                  | Type safety across all layers           |
| Database      | PostgreSQL 16 via Supabase           | Managed, pgvector-ready                 |
| ORM           | Drizzle ORM                          | Type-safe, migration-based, SQL-close   |
| Auth          | Supabase Auth                        | Email + Google OAuth, SSR-compatible    |
| AI            | Vercel AI SDK + Groq (llama-3.3-70b) | Provider-agnostic, structured output    |
| Vector Search | pgvector                             | RAG over user content                   |
| Styling       | Tailwind CSS v4 + shadcn/ui          | Utility-first, accessible components    |
| Validation    | Zod                                  | Schema validation at every boundary     |
| Payments      | Stripe                               | Subscriptions, webhooks, feature gates  |
| Storage       | Supabase Storage                     | PDF and file uploads                    |
| Deployment    | Vercel                               | Edge-deployed, CI/CD via GitHub Actions |

See [`docs/adr/`](./docs/adr/) for full architectural rationale.

---

## Architecture

Clean architecture with strict layer separation:

```
src/
├── app/                    # Next.js App Router (presentation only)
├── components/             # React components (ui/, features/, layouts/)
├── server/
│   ├── actions/            # Server Actions (entry points, thin)
│   └── services/           # Business logic (AI, import, recall)
├── domain/
│   └── services/           # Pure domain logic (SM-2, scoring)
├── lib/
│   ├── db/                 # Drizzle client + schema + migrations
│   ├── ai/                 # AI provider + prompts + schemas
│   ├── auth/               # Supabase SSR auth helpers
│   ├── stripe/             # Stripe client
│   └── storage/            # Supabase Storage helpers
├── types/                  # Shared TypeScript types
└── config/                 # Constants and feature flags
```

**Rule:** Higher layers depend on lower. Domain has zero framework imports. AI provider is swappable via one file (`src/lib/ai/index.ts`).

---

## Database Schema

7 core entities with full referential integrity:

```
users → subjects → roadmaps → concepts
                            ↓
                     knowledge_states (SM-2 state per user per concept)
                     recall_sessions  (activity history)
                     imports          (raw material + vectors)
```

pgvector extension enabled for semantic search over imported content.

---

## Current Status

### Built and Deployed ✅

| Feature                         | Status |
| ------------------------------- | ------ |
| Auth (email + Google OAuth)     | ✅     |
| 3-step onboarding flow          | ✅     |
| Content import (PDF, text, URL) | ✅     |
| AI roadmap generation           | ✅     |
| Concept explanations            | ✅     |
| Active recall sessions (basic)  | ✅     |
| SM-2 spaced repetition          | ✅     |
| Dashboard with stats + streak   | ✅     |
| Stripe subscriptions (Free/Pro) | ✅     |
| CI/CD via GitHub Actions        | ✅     |

### In Progress 🔨

| Feature                                                              | Phase   |
| -------------------------------------------------------------------- | ------- |
| Recall engine overhaul (4 activity types, 8-12 questions, game-like) | Phase 1 |
| AI Notes (structured notes auto-generated per import)                | Phase 2 |
| RAG chat (ask AI questions answered from your own content)           | Phase 3 |
| Material library + full-text search                                  | Phase 4 |
| OS-style UI (iPad home screen, Explorer, roadmap tree)               | Phase 5 |

---

## Local Development

### Prerequisites

- Node.js 20 LTS
- Docker Desktop (Redis only — PostgreSQL is Supabase-managed)
- Git

### Setup

```bash
# 1. Clone and install
git clone git@github.com:estebandev213/cortexos.git
cd cortexos
npm install

# 2. Environment variables
cp .env.example .env.local
# Fill in: DATABASE_URL, Supabase keys, GROQ_API_KEY, Stripe keys

# 3. Start Redis (only local infra needed)
docker compose -f docker/docker-compose.yml up -d

# 4. Dev server
npm run dev
```

### Quality Gates

```bash
npm run typecheck     # TypeScript
npm run lint          # ESLint
npm run format:check  # Prettier
```

All three run automatically on every commit (Husky) and on every PR (GitHub Actions).

---

## ADRs (Architecture Decision Records)

| ADR                                            | Decision                  |
| ---------------------------------------------- | ------------------------- |
| [ADR-0001](./docs/adr/0001-stack-selection.md) | Stack selection rationale |

---

## License

Currently unlicensed (all rights reserved). License to be added before public launch.
