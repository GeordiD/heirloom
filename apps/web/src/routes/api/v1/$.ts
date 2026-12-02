import { getApiOrigin } from '#/server/api-origin.server';
import type { ApiErrorResponse } from '@heirloom/api-contract';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/v1/$')({
  server: {
    handlers: ({ createHandlers }) => createHandlers({ ANY: ({ request }) => forward(request) }),
  },
});

async function forward(request: Request) {
  const incoming = new URL(request.url);
  const upstream = new URL(getApiOrigin());
  upstream.pathname = incoming.pathname;
  upstream.search = incoming.search;

  const headers = new Headers();
  for (const name of ['content-type', 'content-length']) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }

  let bodyComplete = request.body === null;
  const body = request.body?.pipeThrough(
    new TransformStream({
      flush() {
        bodyComplete = true;
      },
    }),
    { preventCancel: true },
  );

  const init = {
    method: request.method,
    headers,
    body,
    duplex: 'half',
    redirect: 'error',
    signal: request.signal,
  } as const;

  try {
    const response = await fetch(upstream, init);
    const responseHeaders = new Headers();
    const contentType = response.headers.get('content-type');
    if (contentType !== null) responseHeaders.set('content-type', contentType);
    // An early response can leave upload bytes unread, so this connection cannot be reused.
    if (!bodyComplete) responseHeaders.set('connection', 'close');
    return new Response(response.body, { status: response.status, headers: responseHeaders });
  } catch (error) {
    console.error('API forwarding failed', error);
    return Response.json(
      { error: { code: 'BAD_GATEWAY', message: 'API unavailable' } } satisfies ApiErrorResponse,
      { status: 502, headers: bodyComplete ? undefined : { connection: 'close' } },
    );
  }
}
