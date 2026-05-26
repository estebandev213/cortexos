# Components

React components organized by purpose.

## Structure

- **`ui/`** — Primitive UI components (Button, Dialog, Input). Sourced from shadcn/ui. No business logic.
- **`forms/`** — Reusable form components with validation.
- **`features/`** — Feature-specific components (roadmap viewer, recall session, etc.).
- **`layouts/`** — Layout components (DashboardLayout, MarketingLayout).

## Rules

- `ui/` components have no knowledge of the application. They are reusable in any project.
- `features/` components consume Server Actions or hooks but do not contain business logic.
- Prefer Server Components by default. Use Client Components only when interactivity is required.
