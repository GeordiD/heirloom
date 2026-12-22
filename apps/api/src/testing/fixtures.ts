/** Data inserted before every e2e test. Tests read names and text from here. */
export const fixtures = {
  user: { email: 'e2e@example.com', name: 'E2E User' },
  recipes: [
    {
      name: 'Spaghetti Carbonara',
      cuisine: 'Italian',
      ingredients: ['200 g spaghetti', '100 g pancetta', '2 eggs'],
      instructions: ['Boil the spaghetti.', 'Fry the pancetta.', 'Toss with the eggs.'],
      notes: ['Save some pasta water.'],
    },
    {
      name: 'Chicken Tikka Masala',
      cuisine: 'Indian',
      ingredients: ['500 g chicken thighs', '1 cup yogurt', '2 tbsp garam masala'],
      instructions: ['Marinate the chicken.', 'Grill the chicken.', 'Simmer in the sauce.'],
      notes: [],
    },
    {
      name: 'Black Bean Tacos',
      cuisine: 'Mexican',
      ingredients: ['1 can black beans', '8 corn tortillas', '1 avocado'],
      instructions: ['Warm the beans.', 'Fill the tortillas.'],
      notes: [],
    },
  ],
  favoriteRecipeName: 'Black Bean Tacos',
  archivedRecipe: {
    name: 'Beef Stroganoff',
    cuisine: 'Russian',
    ingredients: ['500 g beef sirloin', '250 g mushrooms', '1 cup sour cream'],
    instructions: ['Sear the beef.', 'Stir in the sour cream.'],
    notes: [],
  },
  mealPlan: {
    recipeSlot: { dayOfWeek: 'monday', mealType: 'dinner', recipeName: 'Spaghetti Carbonara' },
    customSlot: { dayOfWeek: 'tuesday', mealType: 'lunch', customText: 'Sushi night' },
  },
  shoppingList: [
    { ingredientText: 'Paper towels', checked: false },
    { ingredientText: 'Coffee beans', checked: true },
    { ingredientText: 'Dish soap', checked: false },
  ],
} as const;
