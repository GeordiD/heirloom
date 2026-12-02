import { z } from 'zod';

export const idSchema = z.int32().positive();

export const idParamsSchema = z.object({
  id: z.string().regex(/^\d+$/).transform(Number).pipe(idSchema),
});
