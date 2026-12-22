import { Hono } from 'hono';
import { validator } from 'hono/validator';
import { z } from 'zod';
import { apiError } from '#src/utils/errors';
import { idParamsSchema, validateId, validateJson } from '#src/utils/validation';
import { recipeService, type RecipeDetail, type RecipeSummary } from '#src/services/recipeService';

const updateRecipeInputSchema = z
  .object({ name: z.string().trim().min(1), archived: z.boolean(), isFavorite: z.boolean() })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0);
const markIngredientDoNotUseInputSchema = z.object({ value: z.boolean() });
const upsertIngredientSubstitutionInputSchema = z.object({ ingredient: z.string() });

export const recipeRoutes = new Hono()
  .get('/', async (c) => c.json<RecipeSummary[], 200>(await recipeService.getAllRecipes(), 200))
  .get(
    '/:id',
    validator('param', (input, c) => {
      const result = idParamsSchema.safeParse(input);
      return result.success ? result.data : c.json(apiError('NOT_FOUND', 'Recipe not found'), 404);
    }),
    async (c) => {
      const recipe = await recipeService.getRecipeById(c.req.valid('param').id);
      if (!recipe) {
        return c.json(apiError('NOT_FOUND', 'Recipe not found'), 404);
      }
      return c.json<RecipeDetail, 200>(recipe, 200);
    },
  )
  .patch('/:id', validateId, validateJson(updateRecipeInputSchema), async (c) => {
    const { id } = c.req.valid('param');
    const updated = await recipeService.updateRecipe(id, c.req.valid('json'));
    return updated ? c.body(null, 204) : c.json(apiError('NOT_FOUND', 'Recipe not found'), 404);
  })
  .delete('/:id', validateId, async (c) => {
    const deleted = await recipeService.softDeleteRecipe(c.req.valid('param').id);
    return deleted ? c.body(null, 204) : c.json(apiError('NOT_FOUND', 'Recipe not found'), 404);
  })
  .patch(
    '/ingredients/:id',
    validateId,
    validateJson(markIngredientDoNotUseInputSchema),
    async (c) => {
      const { id } = c.req.valid('param');
      const { value } = c.req.valid('json');
      const updated = await recipeService.markIngredientDoNotUse(id, value);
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
      await recipeService.upsertIngredientSubstitution(id, ingredient);
      return c.body(null, 204);
    },
  );
