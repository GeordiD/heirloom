import type { RecipeSummary } from '@heirloom/api';
import { describe, expect, it } from 'vite-plus/test';
import { emptyRecipeFilters, filterRecipes, type RecipeFilterState } from './filterRecipes';

describe('filterRecipes', () => {
  const recipes = [
    { id: 1, name: 'Spaghetti Carbonara', cuisine: 'Italian' },
    { id: 2, name: 'Italian Wedding Soup', cuisine: 'American' },
    { id: 3, name: 'Toast', cuisine: null },
    { id: 4, name: 'Lasagne', cuisine: 'Italian', isArchived: true },
  ] as RecipeSummary[];

  function matchingNames(filters: Partial<RecipeFilterState>) {
    return filterRecipes(recipes, { ...emptyRecipeFilters, ...filters }).map(({ name }) => name);
  }

  it('should return every unarchived recipe when no filter is set', () => {
    expect(matchingNames({})).toEqual(['Spaghetti Carbonara', 'Italian Wedding Soup', 'Toast']);
  });

  it('should match the search against names regardless of case', () => {
    expect(matchingNames({ search: 'cARBO' })).toEqual(['Spaghetti Carbonara']);
  });

  it('should match the search against names and cuisines', () => {
    expect(matchingNames({ search: 'italian' })).toEqual([
      'Spaghetti Carbonara',
      'Italian Wedding Soup',
    ]);
  });

  it('should keep only the recipes of the chosen cuisine', () => {
    expect(matchingNames({ cuisine: 'Italian' })).toEqual(['Spaghetti Carbonara']);
  });

  it('should include archived recipes when asked to', () => {
    expect(matchingNames({ includeArchived: true })).toContain('Lasagne');
  });

  it('should apply the other filters to archived recipes', () => {
    expect(matchingNames({ includeArchived: true, search: 'lasag' })).toEqual(['Lasagne']);
  });

  it('should require both the search and the cuisine to match', () => {
    expect(matchingNames({ search: 'soup', cuisine: 'Italian' })).toEqual([]);
  });
});
