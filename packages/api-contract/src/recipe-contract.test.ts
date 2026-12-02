import {
  apiErrorResponseSchema,
  recipeDetailParamsSchema,
  recipeDetailResponseSchema,
  recipeListResponseSchema,
} from '@heirloom/api-contract';
import { describe, expect, test } from 'vite-plus/test';

const summary = {
  id: 42,
  name: 'Tomato soup',
  prepTime: null,
  cookTime: '25 minutes',
  totalTime: null,
  servings: '4',
  cuisine: null,
};

const detail = {
  ...summary,
  sourceUrl: '',
  ingredients: [
    {
      name: null,
      items: [{ id: 7, name: 'Crushed tomatoes', isSubstituted: true, isUnused: false }],
    },
  ],
  instructions: ['Simmer until thickened.'],
  notes: [],
};

describe('recipe detail input', () => {
  test('parses a decimal path parameter into a numeric recipe ID', () => {
    expect(recipeDetailParamsSchema.parse({ id: '0042' })).toEqual({ id: 42 });
    expect(recipeDetailParamsSchema.parse({ id: '2147483647' })).toEqual({ id: 2_147_483_647 });
  });

  test.each(['', '0', '-1', '1.5', '1e2', '0x2a', ' 42', '2147483648', undefined, null, 42])(
    'rejects invalid path ID %j',
    (id) => {
      expect(recipeDetailParamsSchema.safeParse({ id }).success).toBe(false);
    },
  );
});

describe('recipe responses', () => {
  test('accepts empty lists and exposes only summary fields', () => {
    expect(recipeListResponseSchema.parse([])).toEqual([]);
    expect(recipeListResponseSchema.parse([{ ...detail, deletedAt: null }])).toEqual([summary]);
  });

  test('requires nullable fields to be present', () => {
    const { cuisine, ...withoutCuisine } = summary;
    expect(recipeListResponseSchema.safeParse([{ ...withoutCuisine, cuisine }]).success).toBe(true);
    expect(recipeListResponseSchema.safeParse([withoutCuisine]).success).toBe(false);
  });

  test('round-trips detail over JSON and strips nested storage fields', () => {
    const [group] = detail.ingredients;
    const [ingredient] = group.items;
    const withInternalFields = {
      ...detail,
      ingredients: [{ ...group, items: [{ ...ingredient, groupId: 4, sortOrder: 0 }] }],
    };

    expect(
      recipeDetailResponseSchema.parse(JSON.parse(JSON.stringify(withInternalFields))),
    ).toEqual(detail);
  });

  test('requires ingredient names and boolean flags, and rejects null as a success response', () => {
    const [group] = detail.ingredients;
    const [ingredient] = group.items;
    expect(recipeDetailResponseSchema.safeParse(null).success).toBe(false);
    expect(
      recipeDetailResponseSchema.safeParse({
        ...detail,
        ingredients: [{ ...group, items: [{ ...ingredient, name: null }] }],
      }).success,
    ).toBe(false);
    expect(
      recipeDetailResponseSchema.safeParse({
        ...detail,
        ingredients: [{ ...group, items: [{ ...ingredient, isUnused: null }] }],
      }).success,
    ).toBe(false);
  });
});

describe('API errors', () => {
  test('uses a stable code and message without exposing internal details', () => {
    const error = { code: 'RECIPE_NOT_FOUND', message: 'Recipe not found' };
    expect(apiErrorResponseSchema.parse({ error: { ...error, stack: 'internal' } })).toEqual({
      error,
    });
  });

  test.each([{ code: '' }, { code: 'INVALID_INPUT' }, { message: 'Invalid recipe ID' }])(
    'rejects missing or empty error fields: %j',
    (error) => {
      expect(apiErrorResponseSchema.safeParse({ error }).success).toBe(false);
    },
  );
});
