import { idParamsSchema } from '@heirloom/api-contract';
import { validator } from 'hono/validator';
import type { z } from 'zod';
import { apiError } from './errors';

export const validateJson = <Schema extends z.ZodType>(schema: Schema) =>
  validator('json', (input: z.input<Schema>, c) => {
    const result = schema.safeParse(input);
    return result.success
      ? result.data
      : c.json(apiError('INVALID_INPUT', 'Invalid request body'), 400);
  });

export const validateId = validator('param', (input, c) => {
  const result = idParamsSchema.safeParse(input);
  return result.success ? result.data : c.json(apiError('INVALID_INPUT', 'Invalid ID'), 400);
});
