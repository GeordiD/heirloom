# Heirloom

Heirloom uses a [Vite+](https://viteplus.dev/) pnpm workspace. `apps/web` runs TanStack Start and Nitro. `apps/api` runs Hono and owns Postgres, Drizzle migrations, and recipe imports. The API validates HTTP inputs with Zod. See the [API split plan](docs/plans/api-web-split.md).

## Development

Put `DATABASE_URL` (pointing to `localhost:5432`) and `ANTHROPIC_API_KEY` in `apps/api/.env.local`. Run from the workspace root:

```bash
vp install
vp run db
vp run @heirloom/api#db:migrate
vp run dev
```

`vp run db` starts only Postgres and waits for it to be healthy. Run migrations on first setup and after pulling new migrations. If the full Compose stack is already running, stop `app` and `api` first to free port 3000 for the web dev server.

`pnpm db` and `pnpm dev` run the same scripts. Bare `vp dev` starts Vite, not the workspace script. If Compose warns about `ANTHROPIC_API_KEY` during `vp run db`, Postgres does not need that key; the local API loads it from `apps/api/.env.local`.

Open `http://localhost:3000`. Web SSR and its API forwarder default to `http://127.0.0.1:3001` in development. Set `API_ORIGIN` in the web process environment to override it.

To test from a phone on the same Wi-Fi, run `vp run dev:network` instead of `vp run dev` and open the Network URL printed by Vite. Only the web dev server binds to the network; the API stays on loopback and is reachable through the web forwarder. Use this mode on a trusted network.

Run `vp check` and `vp test run` for validation.

## Production build

```bash
vp run @heirloom/web#build
vp run @heirloom/api#build
```

The build outputs are `apps/web/.output` and `apps/api/dist`. Run `docker compose up --build` from the root to deploy both with Postgres. Compose takes `ANTHROPIC_API_KEY` from the shell or root `.env` file. The `migrate` service must succeed before the API starts. Only the web serves HTTP on a published port. Keep the web origin behind the existing access boundary, including its `/api/v1` routes.

Production runs on Coolify with the Docker Compose build pack and [`docker-compose.coolify.yml`](docker-compose.coolify.yml). That file uses the Coolify-managed Postgres instead of its own, so the app needs "Connect To Predefined Network" enabled and `DATABASE_URL` and `ANTHROPIC_API_KEY` set in Coolify.

## Styling

[Tailwind CSS](https://tailwindcss.com/) is configured in `apps/web/vite.config.ts` and `apps/web/src/styles.css`.

## UI components

UI components come from [Mantine](https://mantine.dev/) and are imported directly at call sites. See [`docs/plans/mantine-migration.md`](docs/plans/mantine-migration.md) for the theme and styling decisions.

## Routing

This project uses [TanStack Router](https://tanstack.com/router) with file-based routing. Routes are managed as files in `apps/web/src/routes`.

### Adding A Route

To add a route, create a file in `apps/web/src/routes`.

TanStack will automatically generate the content of the route file for you.

Now that you have two routes you can use a `Link` component to navigate between them.

### Adding Links

To use SPA (Single Page Application) navigation you will need to import the `Link` component from `@tanstack/react-router`.

```tsx
import { Link } from '@tanstack/react-router';
```

Then anywhere in your JSX you can use it like so:

```tsx
<Link to="/about">About</Link>
```

This will create a link that will navigate to the `/about` route.

More information on the `Link` component can be found in the [Link documentation](https://tanstack.com/router/v1/docs/framework/react/api/router/linkComponent).

### Using A Layout

In the File Based Routing setup the layout is located in `apps/web/src/routes/__root.tsx`. Anything you add to the root route will appear in all the routes. The route content will appear in the JSX where you render `{children}` in the `shellComponent`.

Here is an example layout that includes a header:

```tsx
import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router';

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'My App' },
    ],
  }),
  shellComponent: ({ children }) => (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <header>
          <nav>
            <Link to="/">Home</Link>
            <Link to="/about">About</Link>
          </nav>
        </header>
        {children}
        <Scripts />
      </body>
    </html>
  ),
});
```

More information on layouts can be found in the [Layouts documentation](https://tanstack.com/router/latest/docs/framework/react/guide/routing-concepts#layouts).

## API routes

Add `/api/v1` routes to Hono in [`apps/api/src/controllers`](apps/api/src/controllers/AGENTS.md). Controllers declare the response type and status at the JSON boundary, using the service's named result type when the shapes match. The web can import those types from `@heirloom/api` and uses `hono/client` with `AppType` for typed calls. Imports across the app boundary must be type-only. Browser requests use the same-origin web forwarder; SSR calls the API directly using `API_ORIGIN`, which is required in production.

## Data Fetching

There are multiple ways to fetch data in your application. You can use TanStack Query to fetch data from a server. But you can also use the `loader` functionality built into TanStack Router to load the data for a route before it's rendered.

For example:

```tsx
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/people')({
  loader: async () => {
    const response = await fetch('https://swapi.dev/api/people');
    return response.json();
  },
  component: PeopleComponent,
});

function PeopleComponent() {
  const data = Route.useLoaderData();
  return (
    <ul>
      {data.results.map((person) => (
        <li key={person.name}>{person.name}</li>
      ))}
    </ul>
  );
}
```

Loaders simplify your data fetching logic dramatically. Check out more information in the [Loader documentation](https://tanstack.com/router/latest/docs/framework/react/guide/data-loading#loader-parameters).

# Demo files

Files prefixed with `demo` can be safely deleted. They are there to provide a starting point for you to play around with the features you've installed.

# Learn More

You can learn more about all of the offerings from TanStack in the [TanStack documentation](https://tanstack.com).

For TanStack Start specific documentation, visit [TanStack Start](https://tanstack.com/start).
