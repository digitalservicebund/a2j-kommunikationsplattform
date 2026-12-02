# 11. Revised codebase structure

Date: 2026-11-30

## Status

Accepted

## Context

After about three months of experience with [recent refactorings][refactor] to the project codebase structure, we see more room for improvement. We have just [moved `app/domains/verfahren/` to just `app/domain/`][domain-folder] to reduce unnecessary nesting; in addition, we want to address the following issues:

- The structure within `app/domain/` still seems complicated in some places — for instance, `entities/` has one sub-folder per entity, but most of these contain just a single file.

- Domain and API entities are often intermixed or used interchangeably, making the boundaries between these unclear.

- There is no clear place for purely presentational logic shared between components and routes. Such code is now often found within `app/domain/` but is arguably not domain logic.

[refactor]: https://github.com/digitalservicebund/a2j-kommunikationsplattform/pull/709/changes
[domain-folder]: https://github.com/digitalservicebund/a2j-kommunikationsplattform/commit/72bb8bb54c0541fa9d784ebca08334ef3391f1ca

## Decision

Reorganize the codebase structure around an explicit set of architectural layers with accompanying dependency rules:

1. **Core layer (`app/core/`):** Generic helpers and services, such as for logging and configuration. Not allowed to contain any domain-specific code or depend on any other layer.

2. **API client layer (`app/api/`):** Communication with the KomPla API, including API input / output schemas. May only access the core layer.

3. **Domain layer (`app/domain/`):** Domain entity schemas and domain logic, as well as functions for performing domain operations like retrieving and creating a _Verfahren_. May only access the core and API client layers.

4. **UI layer (`app/ui/`)**: Components, hooks and presentation-related helpers. May only access the domain and core layers.

5. **Routes layer (`app/routes/`):** The app's route implementations. May access only the core, domain and UI layers.

The following diagram shows the layers and their allowed dependencies (an arrow from A to B means "A may access B"):

```mermaid
flowchart TD
    routes["<b>Routes layer</b><br/>(app/routes/)"]
    ui["<b>UI layer</b><br/>(app/ui/)"]
    domain["<b>Domain layer</b><br/>(app/domain/)"]
    api["<b>API client layer</b><br/>(app/api/)"]
    core["<b>Core layer</b><br/>(app/core/)"]

    routes --> ui
    routes --> domain
    routes --> core
    ui --> domain
    ui --> core
    domain --> api
    domain --> core
    api --> core
```

### Main Changes

Within the `app/` directory, we will:

- Create `core/`, `api/` and `ui/` directories
- Move `config/`, `services/` and `utils/` into `core/`, and `sentry.ts` into `core/services/`
- Move `domain/infrastructure/api/apiClient.ts` and `domain/infrastructure/schemas/` into `api/`
- Flatten `domain/entities` and remove `.entity` from the entity filenames, e.g. `domain/entities/verfahren/verfahren.entity.ts` becomes just `domain/entities/verfahren.ts`.
  - Only the `codelisten/` sub-folder is kept, as it groups the many closely related _Codelisten_ (code lists) entities.
- Move `domain/infrastructure/repositories/` to `domain/repositories/` (repositories are a proper part of the domain layer)
- Move `components/` into `ui/`, and `components/hooks/` into `ui/hooks/`
- Move CSS files into `ui/stylesheets/`
- Move presentation-only code from `domain/**` into `ui/helpers/`
- Move route-specific code (e.g., `requireAuthSession`) from `domain/**` into `routes/helpers/`
- Move presentation-focused logic in `domain/` to `ui/`
- Move `middleware/` into `routes/`

This results in a directory structure close to the following (tests omitted):

```
app/
├── api/
│   ├── apiClient.ts
│   └── schemas/
├── core/
│   ├── config/
│   ├── services/
│   └── utils/
├── domain/
│   ├── application/
│   ├── entities/
│   │   ├── codelisten/
│   │   ├── verfahren.ts
│   │   └── …
│   ├── repositories/
│   └── services/
├── routes/
│   ├── middleware/
│   ├── helpers/
│   ├── _index.tsx
│   └── …
├── ui/
│   ├── components/
│   ├── helpers/
│   ├── hooks/
│   └── stylesheets/
├── entry.client.tsx
├── entry.server.tsx
├── root.tsx
├── rootHeaders.ts
└── routes.ts
```

### Enforcement

To protect the layer structure, we will use Oxlint's [`eslint/no-restricted-imports` rule][no-restricted-imports] to forbid unintended dependencies between code in the different layer directories. The rule's `message` configuration option allows us to add short explanations for why particular imports are forbidden, helping both human developers and AI agents.

[no-restricted-imports]: https://oxc.rs/docs/guide/usage/linter/rules/eslint/no-restricted-imports.html

## Consequences

With these changes, it should be much easier to know where to place a particular piece of code. The linter rules ensure that the layer structure is maintained in the long term.

As we gain experience with the new structure, we will continuously tweak it (along with the linter rules and documentation) to match new needs.
