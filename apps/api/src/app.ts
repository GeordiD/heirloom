import { HttpError } from '#src/utils/createError';
import type { ApiErrorResponse } from '@heirloom/api-contract';
import { Hono } from 'hono';
import type { ApplyGlobalResponse } from 'hono/client';
import { HTTPException } from 'hono/http-exception';
import { apiError } from '#src/controllers/errors';
import { importRoutes } from '#src/controllers/imports';
import { mealPlanRoutes } from '#src/controllers/meal-plan';
import { recipeRoutes } from '#src/controllers/recipes';
import { shoppingListRoutes } from '#src/controllers/shopping-list';

export const app = new Hono({ strict: false })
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
  .route('/api/v1/recipes', recipeRoutes)
  .route('/api/v1/meal-plan', mealPlanRoutes)
  .route('/api/v1/shopping-list', shoppingListRoutes)
  .route('/api/v1/recipe-imports', importRoutes);

export type AppType = ApplyGlobalResponse<
  typeof app,
  {
    403: { json: ApiErrorResponse };
    404: { json: ApiErrorResponse };
    500: { json: ApiErrorResponse };
  }
>;
