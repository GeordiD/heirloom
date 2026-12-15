import { z } from 'zod';

const envSchema = z
  .object({
    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
    LLM_MODE: z.enum(['real', 'fake']).default('real'),
    ANTHROPIC_API_KEY: z.string().min(1).optional(),
  })
  .refine((env) => env.LLM_MODE === 'fake' || env.ANTHROPIC_API_KEY, {
    path: ['ANTHROPIC_API_KEY'],
    message: 'ANTHROPIC_API_KEY is required unless LLM_MODE is fake',
  });

export const env = envSchema.parse(process.env);
