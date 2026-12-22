import { getApiClient } from '#/server/api-client';
import type { RecipeDetail } from '@heirloom/api';
import { ActionIcon } from '@mantine/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { clsx } from 'clsx';
import { parseResponse } from 'hono/client';
import { Star } from 'lucide-react';

export function FavoriteButton({ recipe }: { recipe: RecipeDetail }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { mutate, isPending, variables } = useMutation({
    // Saves repeated taps one at a time, so the last one wins.
    scope: { id: `favorite-recipe-${recipe.id}` },
    // Fails when offline, instead of waiting for the connection to return.
    networkMode: 'always',
    mutationFn: (isFavorite: boolean) =>
      parseResponse(
        getApiClient().api.v1.recipes[':id'].$patch({
          param: { id: String(recipe.id) },
          json: { isFavorite },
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
    onError: (_error, isFavorite) =>
      alert(
        `Failed to ${isFavorite ? 'add recipe to' : 'remove recipe from'} favorites. Please try again.`,
      ),
  });
  const isFavorite = isPending ? variables : recipe.isFavorite;

  return (
    <ActionIcon
      variant="light"
      color="gray"
      size="lg"
      aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
      data-testid="recipe-favorite"
      onClick={() => mutate(!isFavorite)}
    >
      <Star size={18} className={clsx(isFavorite && 'fill-current text-primary')} />
    </ActionIcon>
  );
}
