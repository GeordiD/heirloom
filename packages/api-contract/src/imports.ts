import { z } from 'zod';
import { idSchema } from './ids.ts';

// Validate the encoding without decoding large uploads twice.
const base64DataSchema = z
  .string()
  .min(1)
  .refine((data) => {
    if (data.length % 4 !== 0) return false;
    const padding = data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0;
    return !/[^a-zA-Z0-9+/]/.test(data.slice(0, data.length - padding));
  }, 'Expected base64 data');

const uploadIdSchema = z.uuid();

export const addRecipeByUrlSchema = z.object({ url: z.url() });

export const addRecipeManuallySchema = z.object({
  name: z.string().min(1),
  ingredients: z.array(z.string().min(1)).min(1),
  instructions: z.array(z.string()),
});

export const uploadRecipeFileSchema = z.object({
  data: base64DataSchema,
  fileName: z
    .string()
    .min(1)
    .max(255)
    .refine((name) => !name.includes('/') && !name.includes('\\') && !name.includes('\0')),
});

export const uploadRecipePhotosSchema = z.object({
  photos: z
    .array(
      z.object({
        data: base64DataSchema,
        mimeType: z
          .string()
          .max(127)
          .regex(/^image\/[a-z0-9][a-z0-9.+-]*$/i),
      }),
    )
    .min(1)
    .max(10),
});

export const processRecipeUploadSchema = z.object({ uploadId: uploadIdSchema });
export const recipeUploadResponseSchema = z.object({ uploadId: uploadIdSchema });
export const recipeImportResponseSchema = z.object({ id: idSchema });

export type AddRecipeByUrlInput = z.infer<typeof addRecipeByUrlSchema>;
export type AddRecipeManuallyInput = z.infer<typeof addRecipeManuallySchema>;
export type UploadRecipeFileInput = z.infer<typeof uploadRecipeFileSchema>;
export type UploadRecipePhotosInput = z.infer<typeof uploadRecipePhotosSchema>;
export type ProcessRecipeUploadInput = z.infer<typeof processRecipeUploadSchema>;
export type RecipeUploadResult = z.infer<typeof recipeUploadResponseSchema>;
export type RecipeImportResult = z.infer<typeof recipeImportResponseSchema>;
