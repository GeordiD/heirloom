import { apiErrorResponseSchema, idParamsSchema } from '@heirloom/api-contract';
import { describe, expect, test } from 'vite-plus/test';

describe('numeric path IDs', () => {
  test('parses a decimal path parameter into a numeric ID', () => {
    expect(idParamsSchema.parse({ id: '0042' })).toEqual({ id: 42 });
    expect(idParamsSchema.parse({ id: '2147483647' })).toEqual({ id: 2_147_483_647 });
  });

  test.each(['', '0', '-1', '1.5', '1e2', '0x2a', ' 42', '2147483648', undefined, null, 42])(
    'rejects invalid path ID %j',
    (id) => {
      expect(idParamsSchema.safeParse({ id }).success).toBe(false);
    },
  );
});

describe('API errors', () => {
  test('uses a stable code and message without exposing internal details', () => {
    const error = { code: 'RECIPE_NOT_FOUND', message: 'Recipe not found' };
    expect(apiErrorResponseSchema.parse({ error: { ...error, stack: 'internal' } })).toEqual({
      error,
    });
  });

  test.each([{ code: '' }, { code: 'INVALID_INPUT' }, { message: 'Invalid recipe ID' }])(
    'rejects missing or empty error fields: %j',
    (error) => {
      expect(apiErrorResponseSchema.safeParse({ error }).success).toBe(false);
    },
  );
});
