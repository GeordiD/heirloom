import { readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  apiErrorResponseSchema,
  recipeDetailResponseSchema,
  recipeListResponseSchema,
  recipeUploadResponseSchema,
  type RecipeDetail,
} from '@heirloom/api-contract';
import { serve } from '@hono/node-server';
import { afterAll, beforeAll, expect, test, vi } from 'vite-plus/test';
import { recipeService } from '#src/services/recipeService';
import { app } from './app';

// Automocking evaluates the real modules. Stub client initialization so tests need no credentials.
vi.mock('#src/db/index', () => ({ getDb: vi.fn() }));
vi.mock('#src/services/llmService', () => ({ llmService: { generateObject: vi.fn() } }));
vi.mock('#src/services/recipeService');
vi.mock('#src/services/mealPlanService');
vi.mock('#src/services/shoppingListService');
vi.mock('#src/jobs/add-recipe/index');

const recipes = vi.mocked(recipeService);

const summary = {
  id: 42,
  name: 'Tomato soup',
  prepTime: null,
  cookTime: '25 minutes',
  totalTime: null,
  servings: null,
  cuisine: null,
};
const recipe: RecipeDetail = {
  ...summary,
  sourceUrl: '',
  ingredients: [
    { name: null, items: [{ id: 1, name: 'Tomatoes', isSubstituted: false, isUnused: false }] },
  ],
  instructions: ['Simmer.'],
  notes: [],
};
recipes.getAllRecipes.mockResolvedValue([summary]);
recipes.getRecipeById.mockImplementation(async (id) => (id === recipe.id ? recipe : null));
recipes.updateRecipeName.mockImplementation(async (id) => id === recipe.id);

let server: ReturnType<typeof serve>;
let base: string;

beforeAll(async () => {
  base = await new Promise<string>((resolve) => {
    server = serve({ fetch: app.fetch, port: 0, hostname: '127.0.0.1' }, ({ port }) => {
      resolve(`http://127.0.0.1:${port}/api/v1`);
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

test('serves the recipe contract over HTTP', async () => {
  const list = await fetch(`${base}/recipes`);
  expect(list.status).toBe(200);
  expect(recipeListResponseSchema.parse(await list.json())).toEqual([summary]);

  const detail = await fetch(`${base}/recipes/0042`);
  expect(detail.status).toBe(200);
  expect(recipeDetailResponseSchema.parse(await detail.json())).toEqual(recipe);
  expect(recipes.getRecipeById.mock.calls).toContainEqual([42]);
});

test.each(['999', 'not-an-id', '2147483648'])('returns a JSON 404 for recipe %s', async (id) => {
  const response = await fetch(`${base}/recipes/${id}`);
  expect(response.status).toBe(404);
  expect(apiErrorResponseSchema.parse(await response.json()).error.code).toBe('NOT_FOUND');
});

test('validates JSON before calling a recipe mutation', async () => {
  const patch = (body: string) =>
    fetch(`${base}/recipes/42`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body,
    });
  const malformed = await patch('{');
  expect(malformed.status).toBe(400);
  expect(apiErrorResponseSchema.parse(await malformed.json()).error.code).toBe('INVALID_INPUT');
  expect((await patch('{"name":0}')).status).toBe(400);
  expect(recipes.updateRecipeName.mock.calls).toHaveLength(0);

  const success = await patch('{"name":"New name"}');
  expect(success.status).toBe(204);
  expect(recipes.updateRecipeName.mock.calls).toContainEqual([42, 'New name']);
});

test('accepts a chunked file upload on the real HTTP listener', async () => {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('{"data":"SGVsbG8=","fileName":"soup.txt"}'));
      controller.close();
    },
  });
  const init = {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    duplex: 'half',
  } as const;
  const response = await fetch(`${base}/recipe-imports/file/upload`, init);
  expect(response.status).toBe(201);
  const { uploadId } = recipeUploadResponseSchema.parse(await response.json());
  const dir = join(tmpdir(), 'heirloom-files', uploadId);
  try {
    expect(await readFile(join(dir, 'recipe.txt'), 'utf8')).toBe('Hello');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test.each([false, true])('rejects an oversized upload (chunked: %s)', async (chunked) => {
  const chunk = new Uint8Array(1024 * 1024).fill(32);
  let remaining = 15;
  const body = chunked
    ? new ReadableStream<Uint8Array>({
        pull(controller) {
          if (remaining-- > 0) controller.enqueue(chunk);
          else controller.close();
        },
      })
    : new Uint8Array(15 * chunk.length).fill(32);
  const init = {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    duplex: 'half',
  } as const;
  const response = await fetch(`${base}/recipe-imports/file/upload`, init);
  expect(response.status).toBe(413);
  expect(apiErrorResponseSchema.parse(await response.json()).error.code).toBe('PAYLOAD_TOO_LARGE');
});
