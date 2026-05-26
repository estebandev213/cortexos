# CortexOS

> AI learning operating system for high-performance students and ambitious autodidacts.

CortexOS turns study time into measurable capability. The product reduces cognitive overload, enforces active recall, and makes progress visible combining personalized roadmaps, AI-generated recall checks, and spaced repetition into a single execution system.

## Tech Stack

| Layer                | Technology                               |
| -------------------- | ---------------------------------------- |
| Framework            | Next.js 16 (App Router)                  |
| Language             | TypeScript (strict)                      |
| Database             | PostgreSQL 16                            |
| ORM                  | Drizzle ORM                              |
| Auth                 | Supabase Auth                            |
| AI                   | Vercel AI SDK (Gemini 2.0 Flash, Ollama) |
| Styling              | Tailwind CSS v4 + shadcn/ui              |
| Server State         | TanStack Query                           |
| Client State         | Zustand                                  |
| Validation           | Zod                                      |
| Payments             | Stripe                                   |
| Analytics            | PostHog                                  |
| Monitoring           | Sentry                                   |
| Local Infrastructure | Docker Compose                           |
| Deployment           | Vercel (MVP), AWS ECS Fargate (planned)  |

See [`docs/adr/0001-stack-selection.md`](./docs/adr/0001-stack-selection.md) for the full rationale.

## Architecture

Clean architecture layering separates concerns:

```md
src/
├── app/ Next.js App Router (presentation)
├── components/ React components (UI)
├── server/ Server-only code (actions, services, repositories)
├── domain/ Pure business logic (no I/O, no framework)
├── lib/ External integrations (db, ai, auth, payments)
├── hooks/ Client-side React hooks
├── stores/ Zustand client state
├── types/ Shared TypeScript types
└── config/ Environment and constants
```

Each layer has a documented purpose. See the `README.md` inside `src/server/`, `src/domain/`, `src/lib/`, and `src/components/`.

## Local Development

### Prerequisites

- Node.js 20 LTS
- Docker Desktop
- Git

### Setup

```bash
# 1. Clone and install
git clone git@github.com:estebandev213/cortexos.git
cd cortexos
npm install

# 2. Set up environment variables
cp .env.example .env.local
# Edit .env.local with your local values

# 3. Start infrastructure (PostgreSQL + Redis)
docker compose -f docker/docker-compose.yml up -d

# 4. Start the dev server
npm run dev
```

The app runs at `http://localhost:3000`.

### Quality Gates

```bash
npm run typecheck    # TypeScript validation
npm run lint         # ESLint
npm run format       # Prettier formatting
```

All three run automatically on every commit via Husky pre-commit hooks.

## Project Status

This is a portfolio project being built in public.
Follow along via the commit history and the ADRs in [`docs/adr/`](./docs/adr/).

## License

Currently unlicensed (all rights reserved). License to be added before public launch.
