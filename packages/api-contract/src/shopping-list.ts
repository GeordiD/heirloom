import { z } from 'zod';
import { idSchema } from './ids.ts';

export const shoppingListItemResponseSchema = z.object({
  id: idSchema,
  recipeId: idSchema.nullable(),
  recipeName: z.string().nullable(),
  mealId: idSchema.nullable(),
  mealCustomText: z.string().nullable(),
  ingredientText: z.string(),
  checked: z.boolean(),
  sortOrder: z.int32(),
});

export const shoppingListItemsResponseSchema = z.array(shoppingListItemResponseSchema);

const shoppingListSchema = z.object({
  mealPlanId: idSchema,
  items: shoppingListItemsResponseSchema,
});

export const shoppingListResponseSchema = shoppingListSchema.nullable();

const carryoverManualItemSchema = z.object({ id: idSchema, ingredientText: z.string() });

export const shoppingListCreationDataResponseSchema = z.object({
  mealPlanId: idSchema,
  recipes: z.array(
    z.object({
      id: idSchema,
      name: z.string(),
      ingredients: z.array(z.object({ id: idSchema, text: z.string() })),
    }),
  ),
  customMeals: z.array(z.object({ mealId: idSchema, name: z.string() })),
  manualItems: z.array(carryoverManualItemSchema),
});

const shoppingListItemInputSchema = z.object({
  recipeId: idSchema.nullable(),
  mealId: idSchema.nullable(),
  ingredientText: z.string(),
});

export const replaceShoppingListRequestSchema = z.object({
  mealPlanId: idSchema,
  items: z.array(shoppingListItemInputSchema).min(1),
});

export const addShoppingListItemRequestSchema = z.object({ ingredientText: z.string() });

export const updateShoppingListItemRequestSchema = z.object({ checked: z.boolean() });

export type ShoppingListItem = z.infer<typeof shoppingListItemResponseSchema>;
export type ShoppingList = z.infer<typeof shoppingListSchema>;
export type CarryoverManualItem = z.infer<typeof carryoverManualItemSchema>;
export type ShoppingListCreationData = z.infer<typeof shoppingListCreationDataResponseSchema>;
export type ShoppingListItemInput = z.input<typeof shoppingListItemInputSchema>;
export type ReplaceShoppingListRequest = z.input<typeof replaceShoppingListRequestSchema>;
export type UpdateShoppingListItemRequest = z.input<typeof updateShoppingListItemRequestSchema>;
