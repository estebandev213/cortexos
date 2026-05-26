# Server Layer

Server-only code. Never bundled to the client.

## Structure

- **`actions/`** — Next.js Server Actions. Entry points from forms and client components.
- **`services/`** — Business logic orchestration. Coordinates repositories, domain logic, and external integrations.
- **`repositories/`** — Data access. The only layer that talks to the database directly.

## Rules

- Server Actions delegate to services. They do not contain business logic.
- Services do not access the database directly — they use repositories.
- Repositories return domain models or DTOs, not raw database rows.
