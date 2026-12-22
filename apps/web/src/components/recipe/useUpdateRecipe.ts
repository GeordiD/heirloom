import { getApiClient } from '#/server/api-client';
import type { RecipeUpdate } from '@heirloom/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { parseResponse } from 'hono/client';

export function useUpdateRecipe<Changes extends RecipeUpdate>(
  recipeId: number,
  onError: (changes: Changes) => void,
) {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    // A new recipe id detaches a queued save, which keeps the recipe it was tapped on.
    mutationKey: ['update-recipe', recipeId],
    // One save and refresh at a time, because a reload already running isn't restarted.
    scope: { id: `update-recipe-${recipeId}` },
    // Fails when offline, instead of waiting for the connection to return.
    networkMode: 'always',
    mutationFn: (changes: Changes) =>
      parseResponse(
        getApiClient().api.v1.recipes[':id'].$patch({
          param: { id: String(recipeId) },
          json: changes,
        }),
      ),
    // Pending until the fresh data is in, so the old value never shows again.
    onSuccess: () =>
      Promise.all([
        // Without `sync` the loader reloads in the background and this resolves early.
        router.invalidate({ sync: true }),
        // The list isn't mounted here, and would show its cached recipes first.
        queryClient.invalidateQueries({ queryKey: ['recipes'], refetchType: 'all' }),
      ]),
    onError: (_error, changes) => onError(changes),
  });
}
