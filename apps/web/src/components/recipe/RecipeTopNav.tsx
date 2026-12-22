import { getApiClient } from '#/server/api-client';
import { EditIngredientsModal } from '#/components/recipe/EditIngredientsModal';
import { EditRecipeNameModal } from '#/components/recipe/EditRecipeNameModal';
import type { RecipeDetail } from '@heirloom/api';
import { ActionIcon, Button, Menu } from '@mantine/core';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { parseResponse } from 'hono/client';
import { ChevronLeft, Link2, MoreVertical } from 'lucide-react';
import { useState } from 'react';

export function RecipeTopNav({ recipe }: { recipe: RecipeDetail }) {
  const navigate = useNavigate();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isShowingDeleteConfirm, setIsShowingDeleteConfirm] = useState(false);
  const [isEditNameOpen, setIsEditNameOpen] = useState(false);
  const [isEditIngredientsOpen, setIsEditIngredientsOpen] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await parseResponse(
        getApiClient().api.v1.recipes[':id'].$delete({
          param: { id: String(recipe.id) },
        }),
      );
      await navigate({ to: '/recipes' });
    } catch {
      alert('Failed to delete recipe. Please try again.');
      setIsDeleting(false);
    } finally {
      setIsShowingDeleteConfirm(false);
    }
  };

  const handleToggleArchived = async () => {
    try {
      await parseResponse(
        getApiClient().api.v1.recipes[':id'].$patch({
          param: { id: String(recipe.id) },
          json: { archived: !recipe.isArchived },
        }),
      );
      await Promise.all([
        router.invalidate(),
        // The list isn't mounted here, and would show its cached recipes first.
        queryClient.invalidateQueries({ queryKey: ['recipes'], refetchType: 'all' }),
      ]);
    } catch {
      alert(`Failed to ${recipe.isArchived ? 'unarchive' : 'archive'} recipe. Please try again.`);
    }
  };

  const handleOpenLink = () => {
    window.open(recipe.sourceUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <div className="mb-4 flex h-10 items-center justify-between">
        <ActionIcon
          variant="light"
          color="gray"
          size="lg"
          aria-label="Back to recipes"
          onClick={() => router.history.back()}
        >
          <ChevronLeft size={20} />
        </ActionIcon>

        <div className="flex items-center gap-2">
          {isShowingDeleteConfirm ? (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Are you sure?</span>
              <Button variant="default" size="sm" onClick={() => setIsShowingDeleteConfirm(false)}>
                No
              </Button>
              <Button
                color="red"
                size="sm"
                disabled={isDeleting}
                data-testid="recipe-delete-confirm"
                onClick={handleDelete}
              >
                {isDeleting ? 'Deleting…' : 'Yes'}
              </Button>
            </div>
          ) : (
            <>
              {recipe.sourceUrl && (
                <ActionIcon
                  variant="light"
                  color="gray"
                  size="lg"
                  aria-label="Open recipe source link"
                  onClick={handleOpenLink}
                >
                  <Link2 size={16} />
                </ActionIcon>
              )}

              <Menu position="bottom-end" offset={8}>
                <Menu.Target>
                  <ActionIcon
                    variant="light"
                    color="gray"
                    size="lg"
                    aria-label="More options"
                    data-testid="recipe-menu"
                  >
                    <MoreVertical size={16} />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item data-testid="recipe-rename" onClick={() => setIsEditNameOpen(true)}>
                    Edit Recipe Name
                  </Menu.Item>
                  <Menu.Item
                    data-testid="recipe-edit-ingredients"
                    onClick={() => setIsEditIngredientsOpen(true)}
                  >
                    Edit Recipe
                  </Menu.Item>
                  <Menu.Item
                    data-testid="recipe-archive"
                    onClick={() => void handleToggleArchived()}
                  >
                    {recipe.isArchived ? 'Unarchive recipe' : 'Archive recipe'}
                  </Menu.Item>
                  <Menu.Divider />
                  <Menu.Item
                    color="red"
                    data-testid="recipe-delete"
                    onClick={() => setIsShowingDeleteConfirm(true)}
                  >
                    Delete Recipe
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
            </>
          )}
        </div>
      </div>
      <EditRecipeNameModal
        recipeId={recipe.id}
        currentName={recipe.name}
        open={isEditNameOpen}
        onClose={() => setIsEditNameOpen(false)}
      />
      <EditIngredientsModal
        recipe={recipe}
        open={isEditIngredientsOpen}
        onClose={() => setIsEditIngredientsOpen(false)}
      />
    </>
  );
}
