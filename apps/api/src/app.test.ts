import { readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from '@hono/node-server';
import { afterAll, beforeAll, expect, test, vi } from 'vite-plus/test';
import { z } from 'zod';
import { recipeService } from '#src/services/recipeService';
import { app } from './app';

const recipeQueries = vi.hoisted(() => ({ findMany: vi.fn(), findFirst: vi.fn() }));

// Automocking evaluates the real modules. Stub client initialization so tests need no credentials.
vi.mock('#src/db/index', () => ({
  getDb: async () => ({ query: { recipes: recipeQueries } }),
}));
vi.mock('#src/env', () => ({ env: { LLM_MODE: 'real' } }));
vi.mock('#src/services/llmService', () => ({ llmService: { generateObject: vi.fn() } }));
vi.mock('#src/services/recipeService', { spy: true });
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
  isArchived: false,
  isFavorite: false,
};
const recipe = {
  ...summary,
  sourceUrl: '',
  ingredients: [
    { name: null, items: [{ id: 1, name: 'Tomatoes', isSubstituted: false, isUnused: false }] },
  ],
  instructions: ['Simmer.'],
  notes: [],
};
recipes.updateRecipe.mockImplementation(async (id) => id === recipe.id);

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
  const row = { ...summary, sourceUrl: '', deletedAt: null, archivedAt: null };
  recipeQueries.findMany.mockResolvedValueOnce([row]);
  recipeQueries.findFirst.mockResolvedValueOnce({
    ...row,
    ingredientGroups: [
      {
        name: null,
        ingredients: [
          { id: 1, ingredient: 'Tomatoes', doNotUse: false, sortOrder: 0, substitutions: [] },
        ],
      },
    ],
    instructions: [{ instruction: 'Simmer.' }],
    notes: [],
  });

  const list = await fetch(`${base}/recipes`);
  expect(list.status).toBe(200);
  expect(await list.json()).toStrictEqual([summary]);

  const detail = await fetch(`${base}/recipes/0042`);
  expect(detail.status).toBe(200);
  expect(await detail.json()).toStrictEqual(recipe);
  expect(recipes.getRecipeById.mock.calls).toContainEqual([42]);
});

test('lists archived recipes and marks them as archived', async () => {
  recipeQueries.findMany.mockResolvedValueOnce([{ ...summary, archivedAt: new Date() }]);
  const response = await fetch(`${base}/recipes`);
  expect(await response.json()).toStrictEqual([{ ...summary, isArchived: true }]);
});

test('lists favorite recipes and marks them as favorites', async () => {
  recipeQueries.findMany.mockResolvedValueOnce([
    { ...summary, isFavorite: true, archivedAt: null },
  ]);
  const response = await fetch(`${base}/recipes`);
  expect(await response.json()).toStrictEqual([{ ...summary, isFavorite: true }]);
});

test('serves an empty recipe list as a JSON array', async () => {
  recipeQueries.findMany.mockResolvedValueOnce([]);
  const response = await fetch(`${base}/recipes`);
  expect(response.status).toBe(200);
  expect(await response.json()).toStrictEqual([]);
});

test.each(['999', 'not-an-id', '2147483648'])('returns a JSON 404 for recipe %s', async (id) => {
  const response = await fetch(`${base}/recipes/${id}`);
  expect(response.status).toBe(404);
  expect(await response.json()).toStrictEqual({
    error: { code: 'NOT_FOUND', message: 'Recipe not found' },
  });
});

const patchRecipe = (id: number, body: string) =>
  fetch(`${base}/recipes/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body,
  });

test.each([
  ['{"name":" New name "}', { name: 'New name' }],
  ['{"archived":true}', { archived: true }],
  ['{"archived":false}', { archived: false }],
  ['{"isFavorite":true}', { isFavorite: true }],
  ['{"isFavorite":false}', { isFavorite: false }],
])('updates only the fields in %s', async (body, changes) => {
  const response = await patchRecipe(42, body);
  expect(response.status).toBe(204);
  expect(recipes.updateRecipe.mock.lastCall).toStrictEqual([42, changes]);
});

test('returns a JSON 404 when updating an unknown recipe', async () => {
  const response = await patchRecipe(999, '{"archived":true}');
  expect(response.status).toBe(404);
  expect(await response.json()).toStrictEqual({
    error: { code: 'NOT_FOUND', message: 'Recipe not found' },
  });
});

test('rejects malformed JSON in a recipe update', async () => {
  const response = await patchRecipe(42, '{');
  expect(response.status).toBe(400);
  expect(await response.json()).toStrictEqual({
    error: { code: 'INVALID_INPUT', message: 'Malformed JSON' },
  });
});

test.each([
  '{}',
  '{"unknown":true}',
  '{"name":0}',
  '{"name":"  "}',
  '{"archived":"true"}',
  '{"archived":null}',
  '{"isFavorite":"true"}',
  '{"isFavorite":null}',
  '{"name":"New name","archived":1}',
])('rejects the recipe update %s', async (body) => {
  recipes.updateRecipe.mockClear();
  const response = await patchRecipe(42, body);
  expect(response.status).toBe(400);
  expect(await response.json()).toStrictEqual({
    error: { code: 'INVALID_INPUT', message: 'Invalid request body' },
  });
  expect(recipes.updateRecipe.mock.calls).toHaveLength(0);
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
  const payload = await response.json();
  const uploadId = z.uuid().parse(payload.uploadId);
  const dir = join(tmpdir(), 'heirloom-files', uploadId);
  try {
    expect(payload).toStrictEqual({ uploadId });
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
  expect(await response.json()).toStrictEqual({
    error: { code: 'PAYLOAD_TOO_LARGE', message: 'File is too large (max 10MB)' },
  });
});
