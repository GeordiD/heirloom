import type { AppType } from '@heirloom/api';
import { createIsomorphicFn } from '@tanstack/react-start';
import { hc } from 'hono/client';
import { getApiOrigin } from './api-origin.server';

export const getApiClient = createIsomorphicFn()
  .server(() => hc<AppType>(getApiOrigin()))
  .client(() => hc<AppType>(window.location.origin));
