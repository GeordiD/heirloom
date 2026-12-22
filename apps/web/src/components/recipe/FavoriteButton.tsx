import { useUpdateRecipe } from '#/components/recipe/useUpdateRecipe';
import type { RecipeDetail } from '@heirloom/api';
import { ActionIcon } from '@mantine/core';
import { clsx } from 'clsx';
import { Star } from 'lucide-react';

export function FavoriteButton({ recipe }: { recipe: RecipeDetail }) {
  const { mutate, isPending, variables } = useUpdateRecipe<{ isFavorite: boolean }>(
    recipe.id,
    ({ isFavorite }) =>
      alert(
        `Failed to ${isFavorite ? 'add recipe to' : 'remove recipe from'} favorites. Please try again.`,
      ),
  );
  const isFavorite = isPending ? variables.isFavorite : recipe.isFavorite;

  return (
    <ActionIcon
      variant="light"
      color="gray"
      size="lg"
      aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
      data-testid="recipe-favorite"
      onClick={() => mutate({ isFavorite: !isFavorite })}
    >
      <Star size={18} className={clsx(isFavorite && 'fill-current text-primary')} />
    </ActionIcon>
  );
}
