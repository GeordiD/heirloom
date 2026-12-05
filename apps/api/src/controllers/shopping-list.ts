import { idSchema } from '@heirloom/api-contract';
import { Hono } from 'hono';
import { z } from 'zod';
import { validateId, validateJson } from '#src/utils/validation';
import { mealPlanService } from '#src/services/mealPlanService';
import { recipeService } from '#src/services/recipeService';
import {
  shoppingListService,
  type CarryoverManualItem,
  type ShoppingList,
  type ShoppingListItem,
} from '#src/services/shoppingListService';

const shoppingListItemInputSchema = z.object({
  recipeId: idSchema.nullable(),
  mealId: idSchema.nullable(),
  ingredientText: z.string(),
});

export type ShoppingListItemInput = z.input<typeof shoppingListItemInputSchema>;

const replaceShoppingListRequestSchema = z.object({
  mealPlanId: idSchema,
  items: z.array(shoppingListItemInputSchema).min(1),
});

const addShoppingListItemRequestSchema = z.object({ ingredientText: z.string() });
const updateShoppingListItemRequestSchema = z.object({ checked: z.boolean() });

type ShoppingListCreationData = {
  mealPlanId: number;
  recipes: { id: number; name: string; ingredients: { id: number; text: string }[] }[];
  customMeals: { mealId: number; name: string }[];
  manualItems: CarryoverManualItem[];
};

const USER_ID = 1;

export const shoppingListRoutes = new Hono()
  .get('/', async (c) =>
    c.json<ShoppingList | null, 200>(await shoppingListService.getActiveList(USER_ID), 200),
  )
  .get('/creation-data', async (c) => {
    const mealPlan = await mealPlanService.getMealPlan();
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
      Promise.all(Array.from(recipeIds, (id) => recipeService.getRecipeById(id))),
      shoppingListService.getUncheckedManualItems(USER_ID, mealPlan.id),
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
    return c.json<ShoppingListCreationData, 200>(creationData, 200);
  })
  .put('/', validateJson(replaceShoppingListRequestSchema), async (c) => {
    const { mealPlanId, items } = c.req.valid('json');
    return c.json<ShoppingListItem[], 200>(
      await shoppingListService.addItems(USER_ID, mealPlanId, items),
      200,
    );
  })
  .post('/items', validateJson(addShoppingListItemRequestSchema), async (c) => {
    const mealPlan = await mealPlanService.getMealPlan();
    return c.json<ShoppingListItem, 201>(
      await shoppingListService.addManualItem(
        USER_ID,
        mealPlan.id,
        c.req.valid('json').ingredientText,
      ),
      201,
    );
  })
  .patch('/items/:id', validateId, validateJson(updateShoppingListItemRequestSchema), async (c) =>
    c.json<ShoppingListItem, 200>(
      await shoppingListService.updateItem(c.req.valid('param').id, USER_ID, c.req.valid('json')),
      200,
    ),
  )
  .delete('/items/:id', validateId, async (c) => {
    await shoppingListService.deleteItem(c.req.valid('param').id, USER_ID);
    return c.body(null, 204);
  });
