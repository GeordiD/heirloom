import { z } from 'zod';
import { idSchema } from './ids.ts';

const mealTypeSchema = z.enum(['lunch', 'dinner']);
const dayOfWeekSchema = z.enum([
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
]);

export const mealPlanMealResponseSchema = z.object({
  id: idSchema,
  recipeId: idSchema.nullable(),
  recipeName: z.string().nullable(),
  customText: z.string().nullable(),
  sortOrder: z.int32(),
});

const mealPlanDaySchema = z.object({
  id: idSchema,
  dayOfWeek: dayOfWeekSchema,
  date: z.iso.date(),
  lunch: z.array(mealPlanMealResponseSchema),
  dinner: z.array(mealPlanMealResponseSchema),
});

export const mealPlanResponseSchema = z.object({
  id: idSchema,
  weekStartDay: dayOfWeekSchema,
  days: z.array(mealPlanDaySchema),
});

export const addMealRequestSchema = z.object({
  mealType: mealTypeSchema,
  recipeId: idSchema.optional(),
  customText: z.string().optional(),
});

export const updateMealCustomTextRequestSchema = z.object({ customText: z.string() });

export type MealType = z.infer<typeof mealTypeSchema>;
export type DayOfWeek = z.infer<typeof dayOfWeekSchema>;
export type MealPlanMeal = z.infer<typeof mealPlanMealResponseSchema>;
export type MealPlanDay = z.infer<typeof mealPlanDaySchema>;
export type MealPlan = z.infer<typeof mealPlanResponseSchema>;
export type AddMealRequest = z.input<typeof addMealRequestSchema>;
export type UpdateMealCustomTextRequest = z.input<typeof updateMealCustomTextRequestSchema>;
