# Coding Standards

This document lists the conventions and patterns that should be followed when working on this codebase. Issues that are already caught by our linter and auto-formatting setup (see the [development guide](./development.md)) are not mentioned.

> [!note]
> While most of these guidelines are derived from our existing coding practice, some of these are not yet followed consistently throughout the codebase. We consider these deviations technical debt and strive to fix them over time.

## General

### Code Placement

- Try keeping domain logic out of `app/components/` and `app/routes/`; put
  it into `app/domain/` instead (e.g., functions exported from a file in `app/domain/services/`).

- Conversely, try avoiding purely presentational logic in `app/domain/` and co-locate it with component or route code instead.

### Imports

- When importing local modules, prefer our import aliases (`~/*`, `~tests/*`) over relative imports.

### UI Text

- Do not hardcode user-visible text; instead, always define translation strings in [`app/services/translations/de.ts`](../app/services/translations/de.ts) and use those instead.

- In a component, use our [`useTranslations()` hook](../app/services/translations/context.tsx) to retrieve the translations object, store it in a variable (named `t` by convention) and use that to access the translation strings.

  **Example:**

  ```tsx
  import { useTranslations } from "~/services/translations/context";

  export default function Example() {
    const t = useTranslations();
    return (
      <>
        <h1>{t.routes.example.title}</h1>
        <div>…</div>
      </>
    );
  }
  ```

## Components

### Props

- Component props types should be named `XProps`, where `X` is the name of the component. Prefer object types (`type XProps = { … }`) over `interface`. (To extend another props type, use an intersection: `type XProps = BaseProps & { … }`.) If the component is exported from the module, the props type should be exported as well.

  **Example**:

  ```tsx
  export type MyComponentProps = {
    prop1: string;
    prop2?: number;
  };
  ```

- Wrap the type of the component function's props parameter in `Readonly<>`.

  **Example:**

  ```tsx
  export default function MyComponent({
    prop1,
    prop2,
  }: Readonly<MyComponentProps>) {
    // …
  }
  ```

### JSX

- For components returning a lot of markup, consider using JSX comments and
  blank lines to introduce logical sections.

  **Example:**

  ```tsx
  return (
    <>
      {/* Header */}…{/* Overview Card */}…{/* Timeline */}…
    </>
  );
  ```

  Alternatively or in addition, consider splitting out parts into separate
  helper components. If these are very specific to the "main" component,
  placing them in the same file without exporting them.

## Routes

### File Structure

- Order the contents of a route file as follows:
  1. `middleware` and other route configuration
  2. Loader
  3. Action
  4. Route component
  5. Other components like `ErrorBoundary`

- In long route files with lots of loader and action logic, consider adding
  banner comments to segment the file into "Loader", "Action" and "Component"
  sections.

  **Example:**

  ```ts
  export const middleware = [authMiddleware];

  // ==========================================================================
  // Loader
  // ==========================================================================

  export async function loader({/* … */}: Route.LoaderArgs) {
    // …
  }

  // ==========================================================================
  // Action
  // ==========================================================================

  const ActionInputSchema = z.object({
    vorname: z.string().trim().nullish(),
    nachname: z.string().trim().nullish(),
  });

  export async function action({ request /* , … */ }: Route.ActionArgs) {
    // …
  }

  // ==========================================================================
  // Component
  // ==========================================================================

  export default function RouteComponent({
    loaderData,
    actionData,
  }: Route.ComponentProps) {
    // …
  }
  ```

### Loader & Action Types

- Use React Router's [generated types][react-router-generated-types] for loaders' and actions' parameters, and rely on type inference for their return types.

  **Example:**

  ```ts
  import { Route } from "./+types/example";

  export async function loader({ … }: Route.LoaderArgs) {
    // …
  }

  export async function action({ … }: Route.ActionArgs) {
    // …
  }
  ```

[react-router-generated-types]: https://reactrouter.com/explanation/type-safety

### Input Validation

- Use Zod schemas to validate action inputs, preferably using our [custom utility functions](../app/utils/actionInput.ts).

  **Example:**

  ```ts
  const ActionInputSchema = z.object({
    vorname: z.string().trim().nullish(),
    nachname: z.string().trim().nullish(),
  });

  export async function action({ request }: Route.ActionArgs) {
    const formData = await request.formData();
    const input = parseActionFormData(formData, ActionInputSchema);
    // …
  }
  ```

- In case the route component needs to inspect validation errors in order to show them to the user, prefer the `safe*` versions of the input validation helpers, which allows you to return error data (making it part of the action's inferred return type) rather than throwing it.

  **Example:**

  ```ts
  export async function action({ request }: Route.ActionArgs) {
    const formData = await request.formData();
    const input = safeParseActionFormData(formData, ActionInputSchema);

    if (!input.success) {
      return input.error;
    }

    const { data } = input;
    // …
  }
  ```
