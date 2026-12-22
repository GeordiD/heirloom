import { getDb } from '#src/db/index';
import { recipeIngredientSubstitutions, recipeIngredients, recipes } from '#src/db/schema';
import { eq } from 'drizzle-orm';

export type RecipeSummary = {
  id: number;
  name: string;
  prepTime: string | null;
  cookTime: string | null;
  totalTime: string | null;
  servings: string | null;
  cuisine: string | null;
  isArchived: boolean;
  isFavorite: boolean;
};

export type RecipeUpdate = {
  name?: string;
  archived?: boolean;
  isFavorite?: boolean;
};

export type RecipeIngredient = {
  id: number;
  name: string;
  isSubstituted: boolean;
  isUnused: boolean;
};

export type RecipeDetail = RecipeSummary & {
  sourceUrl: string;
  ingredients: { name: string | null; items: RecipeIngredient[] }[];
  instructions: string[];
  notes: string[];
};

class RecipeService {
  async getAllRecipes(): Promise<RecipeSummary[]> {
    const db = await getDb();

    const rows = await db.query.recipes.findMany({
      where: (r, { isNull }) => isNull(r.deletedAt),
      orderBy: (r, { desc }) => [desc(r.createdAt)],
    });

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      prepTime: r.prepTime,
      cookTime: r.cookTime,
      totalTime: r.totalTime,
      servings: r.servings,
      cuisine: r.cuisine,
      isArchived: r.archivedAt !== null,
      isFavorite: r.isFavorite,
    }));
  }

  async getRecipeById(id: number): Promise<RecipeDetail | null> {
    const db = await getDb();

    const recipe = await db.query.recipes.findFirst({
      where: (r, { eq, isNull, and }) => and(eq(r.id, id), isNull(r.deletedAt)),
      with: {
        ingredientGroups: {
          with: {
            ingredients: {
              with: { substitutions: true },
            },
          },
          orderBy: (g, { asc }) => [asc(g.sortOrder)],
        },
        instructions: {
          orderBy: (i, { asc }) => [asc(i.stepNumber)],
        },
        notes: {
          orderBy: (n, { asc }) => [asc(n.sortOrder)],
        },
      },
    });

    if (!recipe) return null;

    return {
      id: recipe.id,
      name: recipe.name,
      prepTime: recipe.prepTime,
      cookTime: recipe.cookTime,
      totalTime: recipe.totalTime,
      servings: recipe.servings,
      cuisine: recipe.cuisine,
      isArchived: recipe.archivedAt !== null,
      isFavorite: recipe.isFavorite,
      sourceUrl: recipe.sourceUrl,
      ingredients: recipe.ingredientGroups.map((group) => ({
        name: group.name,
        items: group.ingredients
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((ingredient) => {
            const [substitution] = ingredient.substitutions;
            return {
              id: ingredient.id,
              name: substitution?.ingredient ?? ingredient.ingredient,
              isSubstituted: substitution !== undefined,
              isUnused: !!ingredient.doNotUse,
            };
          }),
      })),
      instructions: recipe.instructions.map((i) => i.instruction),
      notes: recipe.notes.map((n) => n.note),
    };
  }

  async updateRecipe(id: number, { name, archived, isFavorite }: RecipeUpdate): Promise<boolean> {
    const db = await getDb();
    const now = new Date();
    // Drizzle leaves columns set to undefined unchanged.
    const archivedAt = archived === undefined ? undefined : archived ? now : null;
    const result = await db
      .update(recipes)
      .set({ name, archivedAt, isFavorite, updatedAt: now })
      .where(eq(recipes.id, id))
      .returning();
    return result.length > 0;
  }

  async markIngredientDoNotUse(recipeIngredientId: number, value = true): Promise<boolean> {
    const db = await getDb();
    const result = await db
      .update(recipeIngredients)
      .set({ doNotUse: value })
      .where(eq(recipeIngredients.id, recipeIngredientId))
      .returning();
    return result.length > 0;
  }

  async upsertIngredientSubstitution(
    recipeIngredientId: number,
    ingredient: string,
  ): Promise<void> {
    const db = await getDb();
    const existing = await db.query.recipeIngredientSubstitutions.findFirst({
      where: (s, { eq }) => eq(s.ingredientId, recipeIngredientId),
    });
    if (existing) {
      await db
        .update(recipeIngredientSubstitutions)
        .set({ ingredient })
        .where(eq(recipeIngredientSubstitutions.id, existing.id));
    } else {
      await db
        .insert(recipeIngredientSubstitutions)
        .values({ ingredientId: recipeIngredientId, ingredient });
    }
  }

  async softDeleteRecipe(id: number): Promise<boolean> {
    const db = await getDb();
    const result = await db
      .update(recipes)
      .set({ deletedAt: new Date() })
      .where(eq(recipes.id, id))
      .returning();
    return result.length > 0;
  }
}

export const recipeService = new RecipeService();
