import {
  markIngredientDoNotUseInputSchema,
  recipeDetailParamsSchema,
  updateRecipeNameInputSchema,
  upsertIngredientSubstitutionInputSchema,
  type RecipeDetail,
  type RecipeSummary,
} from '@heirloom/api-contract';
import { Hono } from 'hono';
import { validator } from 'hono/validator';
import { apiError } from './errors';
import { validateId, validateJson } from './validation';

export interface RecipeReader {
  getAllRecipes(): Promise<RecipeSummary[]>;
  getRecipeById(id: number): Promise<RecipeDetail | null>;
}

export interface RecipeStore extends RecipeReader {
  updateRecipeName(id: number, name: string): Promise<boolean>;
  softDeleteRecipe(id: number): Promise<boolean>;
  markIngredientDoNotUse(id: number, value: boolean): Promise<boolean>;
  upsertIngredientSubstitution(id: number, ingredient: string): Promise<void>;
}

export function recipeRoutes(recipes: RecipeStore) {
  return new Hono()
    .get('/', async (c) => c.json(await recipes.getAllRecipes(), 200))
    .get(
      '/:id',
      validator('param', (input, c) => {
        const result = recipeDetailParamsSchema.safeParse(input);
        return result.success
          ? result.data
          : c.json(apiError('NOT_FOUND', 'Recipe not found'), 404);
      }),
      async (c) => {
        const recipe = await recipes.getRecipeById(c.req.valid('param').id);
        return recipe
          ? c.json(recipe, 200)
          : c.json(apiError('NOT_FOUND', 'Recipe not found'), 404);
      },
    )
    .patch('/:id', validateId, validateJson(updateRecipeNameInputSchema), async (c) => {
      const { id } = c.req.valid('param');
      const { name } = c.req.valid('json');
      const updated = await recipes.updateRecipeName(id, name);
      return updated ? c.body(null, 204) : c.json(apiError('NOT_FOUND', 'Recipe not found'), 404);
    })
    .delete('/:id', validateId, async (c) => {
      const deleted = await recipes.softDeleteRecipe(c.req.valid('param').id);
      return deleted ? c.body(null, 204) : c.json(apiError('NOT_FOUND', 'Recipe not found'), 404);
    })
    .patch(
      '/ingredients/:id',
      validateId,
      validateJson(markIngredientDoNotUseInputSchema),
      async (c) => {
        const { id } = c.req.valid('param');
        const { value } = c.req.valid('json');
        const updated = await recipes.markIngredientDoNotUse(id, value);
        return updated
          ? c.body(null, 204)
          : c.json(apiError('NOT_FOUND', 'Recipe ingredient not found'), 404);
      },
    )
    .put(
      '/ingredients/:id/substitution',
      validateId,
      validateJson(upsertIngredientSubstitutionInputSchema),
      async (c) => {
        const { id } = c.req.valid('param');
        const { ingredient } = c.req.valid('json');
        await recipes.upsertIngredientSubstitution(id, ingredient);
        return c.body(null, 204);
      },
    );
}
