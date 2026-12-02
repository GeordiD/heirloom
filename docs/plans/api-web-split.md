# Vite+ workspace and API split

Move Heirloom into a Vite+ monorepo, keep TanStack Start SSR, and put application data and business logic behind a standalone HTTP API. The web app is the only client for this migration. A future React Native app should be able to use the same versioned API without depending on TanStack Start.

## Target layout

| Path                    | Owns                                                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| Workspace root          | `pnpm-workspace.yaml`, one `pnpm-lock.yaml`, shared Vite+ checks, and Docker Compose                       |
| `apps/web`              | TanStack Start and Nitro, routes and UI, the web `hono/client` setup, the API forwarder, and the PWA       |
| `apps/api`              | Hono HTTP routes, application services, Postgres and Drizzle migrations, Anthropic, and recipe-import jobs |
| `packages/api-contract` | Zod request and response schemas, inferred types, and the shared error shape                               |

Both apps can depend on `@heirloom/api-contract`. It exports framework-independent Zod schemas and their inferred types, not Drizzle models, service types, or Hono route types. Keep the client setup in `apps/web` until there is a second client. The web may import Hono's `AppType` through a type-only public export from `@heirloom/api`, but must not import API implementation at runtime.

## Phase 1: Move to a workspace

Move the existing application intact to `apps/web`, including its current backend code, package-local Vite and TypeScript config, Drizzle config and migrations, public assets, and service worker. Keep the existing TanStack server functions and app behavior. Move the Vite+ toolchain and shared lint, format, and staged checks to the root. Upgrade Vite+ and its bundled tools together so root and app tasks use one version. Keep unrelated application dependency versions unchanged.

Update Docker build paths, runtime asset and migration paths, and app-relative scripts. Keep the current single-app Compose deployment and migration startup behavior in this phase. Preserve route generation, import aliases, and Nitro's current dev and production behavior.

**Review gate:** run `vp check`, `vp test`, the web build, and a Docker Compose smoke test. Verify direct SSR page loads, client navigation, and the PWA asset paths. Check whether the baseline and moved image actually serve JavaScript at `/sw.js`; a generated file in `dist/` alone does not prove the image serves it. Record any pre-existing issue separately. Commit this phase and stop for review.

### Phase 1 baseline notes

- Vitest discovers no test files before or after the move. The web test task starts successfully with `--passWithNoTests`.
- The existing and moved Docker images both return `404` for `/sw.js`. Serwist writes it to `dist/`, but the image serves Nitro's `.output/public`. Leave this unchanged in Phase 1 and address it before validating offline API reads.
- Root and app tasks both use workspace Vite+ 1.8.0. Vitest 5 is bundled, so the old `@voidzero-dev/vite-plus-test` alias is no longer needed. Docker still uses Node 24 Alpine.

## Phase 2: Extract the HTTP contract

Keep `packages/api-contract` as a separate reviewable change. The recipe list and detail schemas, route input, and JSON error shape are the initial contract. Use the recipe schemas and inferred types in the existing TanStack server functions without changing transport. Make wire shapes explicit, including optional and nullable fields, rather than exposing database rows. Do not extract additional schemas ahead of their endpoint migrations.

**Review gate:** review the recipe contract and its validation tests independently of Hono. Confirm that recipe list and detail still work through the existing server functions.

## Phase 3: Extract `apps/api`

1. Add Hono and its official `@hono/node-server` adapter on Node 24. Establish `/api/v1` resource routes with JSON responses, runtime input validation, and a consistent error format. Reuse the shared request schemas at the HTTP boundary and type response payloads against the inferred contract types. Test actual HTTP responses against the schemas rather than parsing every response on both sides.
2. Prove the boundary with `GET /api/v1/recipes` and `GET /api/v1/recipes/:id`. Switch the web reads to `hc<AppType>` from `hono/client`, inferring paths, request types, and status-specific responses from the routes instead of maintaining separate client DTOs. Remove the replaced TanStack recipe-read functions after verifying direct SSR loads, browser navigation, and not-found/error behavior.
3. Move recipe writes, meal planning, shopping lists, and imports in feature-sized commits. Move services and their dependencies into the API, switch each web call site, and remove superseded server functions. Preserve the two-step upload-then-process flow. Test request size limits and uploads with and without a known content length through the real HTTP listener and web forwarder.
4. Move migration execution to an API-owned, once-per-deployment step. Keep the existing database and migration history; do not introduce schema changes. Remove backend dependencies and database and Anthropic credentials from the web runtime.

### Request routing and deployment

Keep one Docker Compose deployment and one public origin. Build and run the web and API services independently. Do not publish the API container's port.

- **Browser:** call same-origin `/api/v1/...`. TanStack Start forwards those requests to Hono, preserving the method, body, response status, and content type. It does not own API validation or business logic.
- **SSR:** call the same Hono routes directly using a server-only API origin on the private Compose network. Do not send SSR requests back through the public web URL.
- **Imports:** run one API instance so both steps can reach the same temporary files. Shared object storage, queues, and multiple instances are out of scope.
- **Access:** do not add app-level auth or widen who can reach the existing web origin. Verify the deployment's access boundary before cutover. A private API port does not make forwarded routes private to the web app itself. Native client access and its auth model are future work.

### PWA caching

Keep the existing navigation and asset caching. Replace the broad `/api/` service worker rule with a bounded Serwist `NetworkFirst` cache for successful, same-origin GET responses on an explicit allowlist: recipe list and detail, meal plan, shopping list, and shopping-list creation data. Set an expiry and entry cap. Fall back when the network request fails, not after a fixed five-second timeout. Writes and imports remain online-only.

Offline API reads are last-known snapshots. They are only available for browser requests that have already populated the cache; SSR calls do not warm it. Verify an online read, a warmed offline read, and a fresh read after reconnecting.

**Review gate:** verify both services build and run in Compose, migrations run once, and the API port is not published. Check SSR, client navigation, writes, all import paths, and the offline behavior against the pre-split baseline. Confirm the web client gets typed requests and responses without bundling API implementation, and that the web runs without backend secrets.
