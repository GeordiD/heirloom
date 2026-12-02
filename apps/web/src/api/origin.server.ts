export function getApiOrigin() {
  const origin = process.env.API_ORIGIN;
  if (origin) return origin;
  if (process.env.NODE_ENV !== 'production') return 'http://127.0.0.1:3001';
  throw new Error('API_ORIGIN is required');
}
