import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recipeService } from './recipeService';

const set = vi.hoisted(() => vi.fn());

vi.mock('#src/db/index', () => ({
  getDb: async () => ({ update: () => ({ set }) }),
}));

describe('recipeService.updateRecipe', () => {
  const now = new Date('2026-01-02T03:04:05Z');

  beforeEach(() => {
    vi.useFakeTimers({ now });
    set.mockReturnValue({ where: () => ({ returning: async () => [{}] }) });
  });

  it.each([
    { archived: true, archivedAt: now },
    { archived: false, archivedAt: null },
  ])('should set archivedAt to $archivedAt when archived is $archived', async (example) => {
    await recipeService.updateRecipe(42, { archived: example.archived });
    expect(set).toHaveBeenLastCalledWith({ archivedAt: example.archivedAt, updatedAt: now });
  });

  it.each([true, false])('should change only the favorite state to %s', async (isFavorite) => {
    await recipeService.updateRecipe(42, { isFavorite });
    expect(set).toHaveBeenLastCalledWith({ isFavorite, updatedAt: now });
  });

  it('should leave archivedAt unchanged when only renaming', async () => {
    await recipeService.updateRecipe(42, { name: 'New name' });
    expect(set).toHaveBeenLastCalledWith({ name: 'New name', updatedAt: now });
  });
});
