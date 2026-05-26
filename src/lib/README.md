# Infrastructure Layer

External integrations and cross-cutting concerns.

## Structure

- **`db/`** — Drizzle ORM setup, schema definitions, query client.
- **`ai/`** — Provider-agnostic AI client (Vercel AI SDK, Gemini, Ollama).
- **`auth/`** — Supabase auth utilities and session helpers.
- **`email/`** — Resend client for transactional emails.
- **`stripe/`** — Stripe client and webhook utilities.
- **`analytics/`** — PostHog client for product analytics.
- **`monitoring/`** — Sentry setup for error tracking.

## Rules

- Each subfolder exposes a clean interface. Consumers do not import vendor SDKs directly.
- All external API access is wrapped here with retries, timeouts, and error handling.
