export type ApiErrorResponse = {
  error: { code: string; message: string };
};

export function apiError(code: string, message: string): ApiErrorResponse {
  return { error: { code, message } };
}
