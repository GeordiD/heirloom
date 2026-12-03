import type { ApiErrorResponse } from '@heirloom/api-contract';

export function apiError(code: string, message: string): ApiErrorResponse {
  return { error: { code, message } };
}
