import { z } from 'zod';

export const updateRecipeNameInputSchema = z.object({ name: z.string().trim().min(1) });

export const markIngredientDoNotUseInputSchema = z.object({ value: z.boolean() });

export const upsertIngredientSubstitutionInputSchema = z.object({ ingredient: z.string() });
