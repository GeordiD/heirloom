import { DetailedError } from 'hono/client';

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (error instanceof DetailedError) {
    return getResponseErrorMessage(error.detail?.data) ?? error.message;
  }
  return error instanceof Error ? error.message : fallback;
}

function getResponseErrorMessage(body: unknown) {
  if (
    body &&
    typeof body === 'object' &&
    'error' in body &&
    body.error &&
    typeof body.error === 'object' &&
    'message' in body.error &&
    typeof body.error.message === 'string'
  ) {
    return body.error.message;
  }
}
