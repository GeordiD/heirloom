import { z } from 'zod';

const recipeIdSchema = z.int32().positive();

export const recipeDetailParamsSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).pipe(recipeIdSchema),
});

const recipeSummarySchema = z.object({
  id: recipeIdSchema,
  name: z.string(),
  prepTime: z.string().nullable(),
  cookTime: z.string().nullable(),
  totalTime: z.string().nullable(),
  servings: z.string().nullable(),
  cuisine: z.string().nullable(),
});

const recipeIngredientSchema = z.object({
  id: z.int32().positive(),
  name: z.string(),
  isSubstituted: z.boolean(),
  isUnused: z.boolean(),
});

export const recipeListResponseSchema = z.array(recipeSummarySchema);

export const recipeDetailResponseSchema = recipeSummarySchema.extend({
  sourceUrl: z.string(),
  ingredients: z.array(
    z.object({
      name: z.string().nullable(),
      items: z.array(recipeIngredientSchema),
    }),
  ),
  instructions: z.array(z.string()),
  notes: z.array(z.string()),
});

export type RecipeDetailParams = z.input<typeof recipeDetailParamsSchema>;
export type RecipeSummary = z.infer<typeof recipeSummarySchema>;
export type RecipeDetail = z.infer<typeof recipeDetailResponseSchema>;
export type RecipeIngredient = z.infer<typeof recipeIngredientSchema>;
