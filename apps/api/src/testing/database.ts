import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../db/schema';
import { fixtures } from './fixtures';

const daysOfWeek = schema.dayOfWeekEnum.enumValues;

/** Empties every table, resets the ids and inserts the fixtures. */
export async function resetDatabase(databaseUrl: string): Promise<void> {
  const pool = new Pool({ connectionString: databaseUrl, max: 1 });
  try {
    const { rows } = await pool.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`,
    );
    const tables = rows.map(({ tablename }) => `"${tablename}"`).join(', ');
    await pool.query(`TRUNCATE ${tables} RESTART IDENTITY CASCADE`);
    await insertFixtures(drizzle(pool, { schema }));
  } finally {
    await pool.end();
  }
}

type Db = ReturnType<typeof drizzle<typeof schema>>;

async function insertFixtures(db: Db) {
  const [user] = await db.insert(schema.users).values(fixtures.user).returning();
  if (!user) throw new Error('Failed to insert fixture user');

  const recipeIdsByName = new Map<string, number>();
  const recipes = [
    ...fixtures.recipes.map((recipe) => ({ ...recipe, archivedAt: null })),
    { ...fixtures.archivedRecipe, archivedAt: new Date() },
  ];
  for (const recipe of recipes) {
    const [row] = await db
      .insert(schema.recipes)
      .values({
        name: recipe.name,
        cuisine: recipe.cuisine,
        sourceUrl: '',
        archivedAt: recipe.archivedAt,
        isFavorite: recipe.name === fixtures.favoriteRecipeName,
      })
      .returning();
    if (!row) throw new Error(`Failed to insert fixture recipe ${recipe.name}`);
    recipeIdsByName.set(recipe.name, row.id);

    const [group] = await db
      .insert(schema.recipeIngredientGroups)
      .values({ recipeId: row.id, sortOrder: 0 })
      .returning();
    if (!group) throw new Error(`Failed to insert ingredient group for ${recipe.name}`);

    await db.insert(schema.recipeIngredients).values(
      recipe.ingredients.map((ingredient, sortOrder) => ({
        groupId: group.id,
        ingredient,
        sortOrder,
      })),
    );
    await db.insert(schema.recipeInstructions).values(
      recipe.instructions.map((instruction, index) => ({
        recipeId: row.id,
        instruction,
        stepNumber: index + 1,
      })),
    );
    if (recipe.notes.length > 0) {
      await db
        .insert(schema.recipeNotes)
        .values(recipe.notes.map((note, sortOrder) => ({ recipeId: row.id, note, sortOrder })));
    }
  }

  const [mealPlan] = await db
    .insert(schema.mealPlans)
    .values({ userId: user.id, weekStartDay: 'sunday' })
    .returning();
  if (!mealPlan) throw new Error('Failed to insert fixture meal plan');

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const days = await db
    .insert(schema.mealPlanDays)
    .values(
      daysOfWeek.map((dayOfWeek, index) => {
        const date = new Date(weekStart);
        date.setDate(weekStart.getDate() + index);
        return { mealPlanId: mealPlan.id, dayOfWeek, date: date.toISOString().split('T')[0]! };
      }),
    )
    .returning();
  const dayId = (dayOfWeek: string) => {
    const day = days.find((d) => d.dayOfWeek === dayOfWeek);
    if (!day) throw new Error(`No fixture meal plan day for ${dayOfWeek}`);
    return day.id;
  };

  const { recipeSlot, customSlot } = fixtures.mealPlan;
  const recipeId = recipeIdsByName.get(recipeSlot.recipeName);
  if (recipeId === undefined) throw new Error(`Unknown fixture recipe ${recipeSlot.recipeName}`);
  await db.insert(schema.mealPlanMeals).values([
    {
      dayId: dayId(recipeSlot.dayOfWeek),
      mealType: recipeSlot.mealType,
      recipeId,
      sortOrder: 0,
    },
    {
      dayId: dayId(customSlot.dayOfWeek),
      mealType: customSlot.mealType,
      customText: customSlot.customText,
      sortOrder: 0,
    },
  ]);

  await db.insert(schema.shoppingListItems).values(
    fixtures.shoppingList.map((item) => ({
      mealPlanId: mealPlan.id,
      ingredientText: item.ingredientText,
      checked: item.checked,
      sortOrder: -1,
    })),
  );
}
