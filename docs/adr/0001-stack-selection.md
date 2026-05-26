# ADR-0001: Stack Selection for CortexOS MVP

- **Status:** Accepted
- **Date:** 2026-05-25
- **Deciders:** Esteban Villagarcia

## Context

CortexOS is a pre-seed SaaS targeting high-performance students and autodidacts. Constraints:

- Solo developer, narrow runway
- Tight MVP timeline (8–10 weeks of focused work)
- AI usage is core but cost-sensitive
- Must demonstrate senior-level engineering judgment for portfolio purposes
- Must remain migratable to enterprise-grade infrastructure (AWS) post-MVP
- Zero budget for paid services during development

The stack must optimize for: time-to-market, type safety end-to-end, AI cost predictability, deployment reproducibility, and future scalability without rewrites.

## Decision

Adopt the following stack for CortexOS MVP:

| Layer                 | Choice                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------- |
| Framework             | Next.js 16 with App Router                                                                              |
| Language              | TypeScript (strict mode + additional strictness flags)                                                  |
| Database              | PostgreSQL 16 (Supabase managed in production, Docker locally)                                          |
| ORM                   | Drizzle ORM                                                                                             |
| Auth                  | Supabase Auth (email + Google OAuth)                                                                    |
| AI                    | Provider-agnostic via Vercel AI SDK; Gemini 2.0 Flash (free tier) primary, Ollama for local development |
| Styling               | Tailwind CSS v4 + shadcn/ui                                                                             |
| Server State          | TanStack Query                                                                                          |
| Client State          | Zustand                                                                                                 |
| Validation            | Zod                                                                                                     |
| Rate Limiting         | Upstash Redis                                                                                           |
| Email                 | Resend                                                                                                  |
| Payments              | Stripe                                                                                                  |
| Analytics             | PostHog                                                                                                 |
| Monitoring            | Sentry                                                                                                  |
| Local Infrastructure  | Docker Compose (PostgreSQL + Redis)                                                                     |
| Deployment (MVP)      | Vercel                                                                                                  |
| Deployment (Post-MVP) | AWS ECS Fargate + RDS + S3 (planned migration)                                                          |

## Consequences

### Positive

- **End-to-end type safety:** TypeScript + Zod + Drizzle creates an unbroken type chain from database to UI.
- **Zero AI cost during development:** Gemini free tier and local Ollama eliminate budget pressure during the entire MVP build.
- **Provider abstraction:** The AI layer is decoupled from any specific vendor. Swapping Gemini for Claude or GPT requires changing one config line.
- **Reproducible local environment:** Docker Compose ensures every developer (and CI) runs identical PostgreSQL and Redis versions.
- **Fast time-to-market:** Vercel + Supabase eliminates infrastructure setup; first deployment achievable in under one hour.
- **Migration path preserved:** Containerized infrastructure and standard PostgreSQL allow seamless migration to AWS without code changes.

### Negative

- **Vercel lock-in risk:** Some Next.js features behave differently outside Vercel. Mitigated by avoiding Vercel-exclusive APIs and planning the AWS migration in Phase 10.
- **Supabase dependency:** Auth, storage, and database are coupled to a single provider for MVP. Mitigated by using standard PostgreSQL features and abstracting auth behind a clean interface.
- **Drizzle has smaller ecosystem than Prisma:** Fewer tutorials, smaller community. Mitigated by Drizzle's transparency — when stuck, the underlying SQL is always visible.

### Neutral

- **Tailwind v4 is recent:** New CSS-first config style. Documentation is still maturing. Acceptable risk for a greenfield project.
- **Next.js 16 ships breaking changes:** Caching behavior and Server Component patterns have evolved. Project is built fresh on current APIs.

## Alternatives Considered

### Alternative A: T3 Stack (Next.js + Prisma + tRPC + NextAuth)

Mature, well-documented, large community. Rejected because:

- Prisma's bundle size penalty on serverless cold starts
- tRPC adds complexity that Server Actions already solve in modern Next.js
- NextAuth requires more setup than Supabase Auth for OAuth + email

### Alternative B: Remix + Postgres + Lucia

Strong web standards, excellent forms handling. Rejected because:

- Smaller ecosystem for AI integrations
- Vercel AI SDK has best-in-class Next.js integration
- Job market signal: Next.js dominates senior fullstack roles

### Alternative C: Django + React SPA

Mature backend, batteries included. Rejected because:

- Splits frontend/backend into separate codebases
- Loses end-to-end TypeScript type safety
- Slower iteration for a solo developer

### Alternative D: OpenAI GPT-4o as primary AI provider

Best-in-class quality. Rejected for MVP because:

- Requires paid account
- Hardcoding OpenAI in code is an anti-pattern; provider abstraction is correct regardless of vendor choice
- Gemini 2.0 Flash is sufficient for our task profile (roadmap generation, quiz generation, answer feedback)

## References

- [Drizzle ORM Documentation](https://orm.drizzle.team)
- [Vercel AI SDK](https://sdk.vercel.ai)
- [Next.js 16 Release Notes](https://nextjs.org/blog)
- [Supabase Auth Documentation](https://supabase.com/docs/guides/auth)
