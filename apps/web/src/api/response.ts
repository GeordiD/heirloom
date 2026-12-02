type ApiResponse<T> =
  | { ok: true; json(): Promise<T> }
  | { ok: false; status: number; json(): Promise<unknown> };

export async function readJson<T>(response: ApiResponse<T>): Promise<T> {
  if (response.ok) return response.json();

  const body = await response.json().catch(() => undefined);
  const message =
    body &&
    typeof body === 'object' &&
    'error' in body &&
    body.error &&
    typeof body.error === 'object' &&
    'message' in body.error &&
    typeof body.error.message === 'string'
      ? body.error.message
      : `API request failed (${response.status})`;
  throw new Error(message);
}

export function checkResponse(response: Response) {
  if (!response.ok) throw new Error(`API request failed (${response.status})`);
}
