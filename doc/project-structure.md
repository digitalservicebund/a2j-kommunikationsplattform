# Project Structure

This document gives an overview of how the source code in `app/` is organized.

## Architectural Layers

We organize the code into architectural layers, each living in its own directory under `app/`. To keep dependencies between the layers clear, each layer may only access a fixed set of other layers:

| Layer      | Directory     | May access        |
| ---------- | ------------- | ----------------- |
| Core       | `app/core/`   | (no other layers) |
| API Client | `app/api/`    | Core              |
| Domain     | `app/domain/` | API client, core  |
| Routes     | `app/routes/` | UI, domain, core  |
| UI         | `app/ui/`     | Domain, core      |

In particular, only the domain layer talks to the API client layer; routes and UI code work with domain entities and operations instead of raw API data. See [ADR 11](./adr/0011-revised-codebase-structure.md) for the reasoning behind this structure.

To ensure that the above layer dependency rules hold in the long term, we have configured Oxlint's [`eslint/no-restricted-imports` rule][no-restricted-imports] to detect violations.

> [!note]
> As of December 2026, not all module dependencies fully comply to the above layering rules yet, and the Oxlint rules have been relaxed to allow for these cases. We will remove these exceptions step by step.

[no-restricted-imports]: https://oxc.rs/docs/guide/usage/linter/rules/eslint/no-restricted-imports.html

## Directory Overview

```sh
app/
│
├── api/
│   ├── apiClient.ts                  # HTTP client for the KomPla API
│   ├── schemas/                      # API request and response schemas
│   └── utils/                        # API error handling
│
├── core/
│   ├── config/                       # App configuration
│   ├── services/                     # Generic services (auth, logging, …)
│   ├── translations/                 # Translation strings and helpers
│   └── utils/                        # Generic helpers (dates, URLs, …)
│
├── domain/
│   ├── application/                  # Use cases orchestrating repositories and services
│   ├── entities/                     # Domain entity types
│   ├── repositories/                 # Domain entity queries and mutations
│   └── services/                     # Pure domain logic (no I/O)
│
├── routes/
│   ├── helpers/                      # Route-specific helpers
│   ├── middleware/                   # Route middleware (e.g., for auth)
│   ├── _index.tsx                    # Route files
│   └── …
│
├── ui/
│   ├── components/                   # React components
│   ├── helpers/                      # Presentation helpers
│   ├── hooks/                        # Shared React hooks
│   └── stylesheets/                  # CSS files
│
├── entry.client.tsx                  # Browser entry point
├── entry.server.tsx                  # Server-side entry point
├── root.tsx                          # Root layout
├── rootHeaders.ts                    # Central response header configuration
└── routes.ts                         # Central route configuration
```

Tests live next to the code they test in `__test__/` directories, and module mocks in `__mocks__/` directories; both are omitted above.

Routes are registered explicitly in `app/routes.ts`, so a file in `app/routes/` only becomes a route once it is listed there. This allows the `helpers/` and `middleware/` subdirectories to live within `app/routes/`.

## Further Reading

- [ADR 11: Revised codebase structure](./adr/0011-revised-codebase-structure.md)
- [ADR 5: Project structure](./adr/0005-project-structure.md) (the previous structure)
- [Architecture overview](./architecture.md)
- [Development guide](./development.md)
