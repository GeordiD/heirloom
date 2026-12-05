import { idSchema } from '@heirloom/api-contract';
import { Hono } from 'hono';
import { z } from 'zod';
import { validateId, validateJson } from '#src/utils/validation';
import { mealPlanService, type MealPlan, type MealPlanMeal } from '#src/services/mealPlanService';

const addMealRequestSchema = z.object({
  mealType: z.enum(['lunch', 'dinner']),
  recipeId: idSchema.optional(),
  customText: z.string().optional(),
});

const updateMealCustomTextRequestSchema = z.object({ customText: z.string() });

export const mealPlanRoutes = new Hono()
  .get('/', async (c) => c.json<MealPlan, 200>(await mealPlanService.getMealPlan(), 200))
  .post('/days/:id/meals', validateId, validateJson(addMealRequestSchema), async (c) => {
    const { id } = c.req.valid('param');
    const { mealType, recipeId, customText } = c.req.valid('json');
    const meal = recipeId !== undefined ? { recipeId } : { customText: customText ?? 'Leftovers' };
    return c.json<MealPlanMeal, 201>(await mealPlanService.addMealToDay(id, mealType, meal), 201);
  })
  .patch('/meals/:id', validateId, validateJson(updateMealCustomTextRequestSchema), async (c) => {
    await mealPlanService.updateMealCustomText(
      c.req.valid('param').id,
      c.req.valid('json').customText,
    );
    return c.body(null, 204);
  })
  .delete('/meals/:id', validateId, async (c) => {
    await mealPlanService.removeMeal(c.req.valid('param').id);
    return c.body(null, 204);
  })
  .delete('/meals', async (c) => {
    await mealPlanService.clearAllMeals();
    return c.body(null, 204);
  });
