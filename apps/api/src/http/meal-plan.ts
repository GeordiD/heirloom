import type { mealPlanService } from '#server/services/mealPlanService';
import { addMealRequestSchema, updateMealCustomTextRequestSchema } from '@heirloom/api-contract';
import { Hono } from 'hono';
import { validateId, validateJson } from './validation';

export type MealPlanRouteService = Pick<
  typeof mealPlanService,
  'getMealPlan' | 'addMealToDay' | 'removeMeal' | 'clearAllMeals' | 'updateMealCustomText'
>;

export function mealPlanRoutes(service: MealPlanRouteService) {
  return new Hono()
    .get('/', async (c) => c.json(await service.getMealPlan(), 200))
    .post('/days/:id/meals', validateId, validateJson(addMealRequestSchema), async (c) => {
      const { id } = c.req.valid('param');
      const { mealType, recipeId, customText } = c.req.valid('json');
      const meal =
        recipeId !== undefined ? { recipeId } : { customText: customText ?? 'Leftovers' };
      return c.json(await service.addMealToDay(id, mealType, meal), 201);
    })
    .patch('/meals/:id', validateId, validateJson(updateMealCustomTextRequestSchema), async (c) => {
      await service.updateMealCustomText(c.req.valid('param').id, c.req.valid('json').customText);
      return c.body(null, 204);
    })
    .delete('/meals/:id', validateId, async (c) => {
      await service.removeMeal(c.req.valid('param').id);
      return c.body(null, 204);
    })
    .delete('/meals', async (c) => {
      await service.clearAllMeals();
      return c.body(null, 204);
    });
}
