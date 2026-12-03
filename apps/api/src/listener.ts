import { serve } from '@hono/node-server';
import { app } from './app';

serve(
  {
    fetch: app.fetch,
    hostname: process.env.HOST ?? '127.0.0.1',
    port: Number(process.env.PORT ?? 3001),
  },
  ({ port }) => console.log(`Heirloom API listening on port ${port}`),
);
