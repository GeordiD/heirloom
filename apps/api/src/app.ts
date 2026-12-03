import { HttpError } from '#src/utils/createError';
import type { ApiErrorResponse } from '@heirloom/api-contract';
import { Hono } from 'hono';
import type { ApplyGlobalResponse } from 'hono/client';
import { HTTPException } from 'hono/http-exception';
import { apiError } from '#src/controllers/errors';
import { importRoutes, type ImportRouteDependencies } from '#src/controllers/imports';
import { mealPlanRoutes, type MealPlanRouteService } from '#src/controllers/meal-plan';
import { recipeRoutes, type RecipeStore } from '#src/controllers/recipes';
import {
  shoppingListRoutes,
  type ShoppingListRouteDependencies,
} from '#src/controllers/shopping-list';

interface AppDependencies {
  recipes: RecipeStore;
  meals: MealPlanRouteService;
  lists: ShoppingListRouteDependencies['lists'];
  imports: ImportRouteDependencies;
}

export function createApp({ recipes, meals, lists, imports }: AppDependencies) {
  return new Hono({ strict: false })
    .get('/healthz', (c) => c.body(null, 204))
    .notFound((c) => c.json(apiError('NOT_FOUND', 'Endpoint not found'), 404))
    .onError((error, c) => {
      if (error instanceof HTTPException && error.status === 400) {
        return c.json(apiError('INVALID_INPUT', 'Malformed JSON'), 400);
      }
      if (error instanceof HttpError && error.statusCode === 403) {
        return c.json(apiError('FORBIDDEN', error.message), 403);
      }
      if (error instanceof HttpError && error.statusCode === 404) {
        return c.json(apiError('NOT_FOUND', error.message), 404);
      }
      console.error(error);
      return c.json(apiError('INTERNAL_ERROR', 'Internal server error'), 500);
    })
    .route('/api/v1/recipes', recipeRoutes(recipes))
    .route('/api/v1/meal-plan', mealPlanRoutes(meals))
    .route('/api/v1/shopping-list', shoppingListRoutes({ recipes, meals, lists }))
    .route('/api/v1/recipe-imports', importRoutes(imports));
}

export type AppType = ApplyGlobalResponse<
  ReturnType<typeof createApp>,
  {
    403: { json: ApiErrorResponse };
    404: { json: ApiErrorResponse };
    500: { json: ApiErrorResponse };
  }
>;
