# API controllers

Controllers translate between HTTP and application code. Keep new handlers skinny: parse and validate the request, call a service or job with plain values, then translate the result into an HTTP response.

- Export one chained Hono sub-app per resource and mount it with `.route()` in `src/app.ts`. Keep handlers inline with their route and validator so Hono can infer `AppType` for the web client.
- Reuse request schemas and response types from `@heirloom/api-contract` and the local validation helpers where applicable. Read validated input with `c.req.valid()`. Set response statuses explicitly and use `apiError()` for structured errors. Handle errors locally only when the route needs a specific HTTP mapping; let the app-level error handler handle the rest.
- Put business rules, multi-step application workflows, database queries, and filesystem writes in services or jobs, not controllers. Pass plain inputs and return plain results. Services and jobs should not take a Hono context or build HTTP responses.
- Import services and jobs directly with `#src/`. They are fixed for the process, so do not pass them through route factories, `app.ts`, `listener.ts`, or Hono context just to make them mockable. Mock the service modules in route tests when needed.

Some existing handlers still contain application logic. Treat this as guidance for new or materially changed code, not a mandate to refactor unrelated handlers. In particular, the existing upload staging flow stays where it is until we revisit it separately.
