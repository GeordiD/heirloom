import type { RecipeData } from '#src/schemas/recipeSchema';

export async function extractRecipeFromPhotosFake(
  _compressedDir: string,
): Promise<{ recipe: RecipeData }> {
  return {
    recipe: {
      name: 'Photographed Waffles',
      cuisine: 'Belgian',
      ingredients: [{ items: ['2 cups flour', '1 cup milk', '2 eggs'] }],
      instructions: ['Whisk the batter.', 'Cook in the waffle iron.'],
    },
  };
}
