import type { mealPlanService } from '#server/services/mealPlanService';
import type { recipeService } from '#server/services/recipeService';
import type { shoppingListService } from '#server/services/shoppingListService';
import {
  addShoppingListItemRequestSchema,
  replaceShoppingListRequestSchema,
  updateShoppingListItemRequestSchema,
  type ShoppingListCreationData,
} from '@heirloom/api-contract';
import { Hono } from 'hono';
import { validateId, validateJson } from './validation';

const USER_ID = 1;

export interface ShoppingListRouteDependencies {
  meals: Pick<typeof mealPlanService, 'getMealPlan'>;
  recipes: Pick<typeof recipeService, 'getRecipeById'>;
  lists: Pick<
    typeof shoppingListService,
    | 'getActiveList'
    | 'getUncheckedManualItems'
    | 'addItems'
    | 'addManualItem'
    | 'updateItem'
    | 'deleteItem'
  >;
}

export function shoppingListRoutes({ meals, recipes, lists }: ShoppingListRouteDependencies) {
  return new Hono()
    .get('/', async (c) => c.json(await lists.getActiveList(USER_ID), 200))
    .get('/creation-data', async (c) => {
      const mealPlan = await meals.getMealPlan();
      const recipeIds = new Set<number>();
      const customMeals: ShoppingListCreationData['customMeals'] = [];

      for (const day of mealPlan.days) {
        for (const meal of [...day.lunch, ...day.dinner]) {
          if (meal.recipeId) {
            recipeIds.add(meal.recipeId);
          } else if (meal.customText && meal.customText !== 'Leftovers') {
            customMeals.push({ mealId: meal.id, name: meal.customText });
          }
        }
      }

      const [fetchedRecipes, manualItems] = await Promise.all([
        Promise.all(Array.from(recipeIds, (id) => recipes.getRecipeById(id))),
        lists.getUncheckedManualItems(USER_ID, mealPlan.id),
      ]);

      const creationData: ShoppingListCreationData = {
        mealPlanId: mealPlan.id,
        recipes: fetchedRecipes
          .filter((recipe) => recipe !== null)
          .map((recipe) => ({
            id: recipe.id,
            name: recipe.name,
            ingredients: recipe.ingredients.flatMap((group) =>
              group.items
                .filter((item) => !item.isUnused)
                .map((item) => ({ id: item.id, text: item.name })),
            ),
          })),
        customMeals,
        manualItems,
      };
      return c.json(creationData, 200);
    })
    .put('/', validateJson(replaceShoppingListRequestSchema), async (c) => {
      const { mealPlanId, items } = c.req.valid('json');
      return c.json(await lists.addItems(USER_ID, mealPlanId, items), 200);
    })
    .post('/items', validateJson(addShoppingListItemRequestSchema), async (c) => {
      const mealPlan = await meals.getMealPlan();
      return c.json(
        await lists.addManualItem(USER_ID, mealPlan.id, c.req.valid('json').ingredientText),
        201,
      );
    })
    .patch('/items/:id', validateId, validateJson(updateShoppingListItemRequestSchema), async (c) =>
      c.json(await lists.updateItem(c.req.valid('param').id, USER_ID, c.req.valid('json')), 200),
    )
    .delete('/items/:id', validateId, async (c) => {
      await lists.deleteItem(c.req.valid('param').id, USER_ID);
      return c.body(null, 204);
    });
}
