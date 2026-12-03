export class HttpError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
  }
}

export function createError(options: {
  statusCode?: number;
  statusMessage?: string;
  message?: string;
}): HttpError {
  return new HttpError(
    options.statusCode ?? 500,
    options.statusMessage ?? options.message ?? 'Internal server error',
  );
}
