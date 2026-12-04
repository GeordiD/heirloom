# API controllers

Controllers translate between HTTP and application code. Keep new handlers skinny: parse and validate the request, call a service or job with plain values, then translate the result into an HTTP response.

- Export one chained Hono sub-app per resource and mount it with `.route()` in `src/app.ts`. Keep handlers inline with their route and validator so Hono can infer `AppType` for the web client.
- Validate requests with Zod and the local validation helpers. Read validated input with `c.req.valid()`. Set response statuses explicitly and use `apiError()` for structured errors. Handle errors locally only when the route needs a specific HTTP mapping; let the app-level error handler handle the rest.
- Put business rules, multi-step application workflows, database queries, and filesystem writes in services or jobs, not controllers. Pass plain inputs and return plain results. Services and jobs should not take a Hono context or build HTTP responses.
- Import services and jobs directly with `#src/`. They are fixed for the process, so do not pass them through route factories, `app.ts`, `listener.ts`, or Hono context just to make them mockable. Mock the service modules in route tests when needed.

## Response types

- Define named service result types in the service that returns them. If the controller sends the result unchanged, import and reuse that type.
- If an endpoint returns a different shape, define that response type in the controller and map the service result to it there. For example, if the recipe endpoint adds response metadata, the controller can define `RecipeDetailResponse` as `{ recipe: RecipeDetail; metadata: RecipeMetadata }`. The service still returns `RecipeDetail`.
- Declare the response type and status at the JSON boundary, for example `c.json<RecipeDetail, 200>(recipe, 200)`. Keep field selection explicit: TypeScript checks assignability but does not strip extra fields. Assert on raw HTTP JSON in route tests.
- Re-export response types needed by the web from `apps/api/src/index.ts` using `export type`. Web code imports them with `import type` from `@heirloom/api` and uses `hc<AppType>` for typed calls. Do not import runtime code across the app boundary.

Some existing handlers still contain application logic. Treat this as guidance for new or materially changed code, not a mandate to refactor unrelated handlers. In particular, the existing upload staging flow stays where it is until we revisit it separately.
