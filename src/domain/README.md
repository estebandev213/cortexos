# Domain Layer

Pure business logic. Zero I/O. Zero framework dependencies.

## Structure

- **`models/`** — Domain entities (User, Roadmap, Concept, KnowledgeState).
- **`services/`** — Pure functions implementing business rules (e.g., SM-2 spaced repetition algorithm).
- **`value-objects/`** — Small immutable types with validation (Email, MasteryLevel, ReviewScore).

## Rules

- No imports from `lib/`, `server/`, or any framework.
- Functions here must be testable without a database or network.
- This layer can be reused in a CLI, worker, or different framework without modification.
