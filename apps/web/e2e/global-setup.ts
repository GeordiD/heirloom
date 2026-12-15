import { resetDatabase, runMigrations } from '@heirloom/api/testing';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { RECIPE_PAGE_PORT } from './constants';

const recipePagePath = new URL('./assets/recipe.html', import.meta.url);

/** Serves the page the URL import test scrapes, so no test depends on the internet. */
async function startRecipePageServer() {
  const server = createServer(async (_request, response) => {
    response.setHeader('content-type', 'text/html');
    response.end(await readFile(recipePagePath));
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(RECIPE_PAGE_PORT, '127.0.0.1', resolve);
  });
  return () =>
    new Promise<void>((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
}

export default async function globalSetup() {
  const container = await new PostgreSqlContainer('postgres:16-alpine').start();
  const stopContainer = () => container.stop();

  let stopRecipePageServer: () => Promise<void>;
  try {
    process.env.DATABASE_URL = container.getConnectionUri();
    await runMigrations(process.env.DATABASE_URL);
    // The web server renders data on its first request, which Playwright makes to see it is up.
    await resetDatabase(process.env.DATABASE_URL);
    stopRecipePageServer = await startRecipePageServer();
  } catch (error) {
    await stopContainer();
    throw error;
  }

  return async () => {
    await stopRecipePageServer();
    await stopContainer();
  };
}
