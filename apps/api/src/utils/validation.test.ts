import { describe, expect, test } from 'vite-plus/test';
import { idParamsSchema } from './validation';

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
