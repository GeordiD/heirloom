import type { RecipeData } from '#src/schemas/recipeSchema';

export async function extractRecipeFake(_content: string): Promise<{ recipe: RecipeData }> {
  return {
    recipe: {
      name: 'Imported Pancakes',
      cuisine: 'American',
      servings: '4 servings',
      ingredients: [{ items: ['2 cups flour', '1 cup milk', '2 eggs'] }],
      instructions: ['Whisk the batter.', 'Fry until golden.'],
      notes: ['Rest the batter for 10 minutes.'],
    },
  };
}
