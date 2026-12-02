import * as imports from '#server/jobs/add-recipe';
import { mealPlanService } from '#server/services/mealPlanService';
import { recipeService } from '#server/services/recipeService';
import { shoppingListService } from '#server/services/shoppingListService';
import { serve } from '@hono/node-server';
import { createApp } from './app';

const app = createApp({
  recipes: recipeService,
  meals: mealPlanService,
  lists: shoppingListService,
  imports,
});

serve(
  {
    fetch: app.fetch,
    hostname: process.env.HOST ?? '127.0.0.1',
    port: Number(process.env.PORT ?? 3001),
  },
  ({ port }) => console.log(`Heirloom API listening on port ${port}`),
);
