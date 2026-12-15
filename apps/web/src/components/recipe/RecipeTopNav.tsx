import { getApiClient } from '#/server/api-client';
import { EditIngredientsModal } from '#/components/recipe/EditIngredientsModal';
import { EditRecipeNameModal } from '#/components/recipe/EditRecipeNameModal';
import { Button } from '#/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu';
import type { RecipeDetail } from '@heirloom/api';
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

  const handleOpenLink = () => {
    window.open(recipe.sourceUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <div className="mb-4 flex h-10 items-center justify-between">
        <Button
          variant="secondary"
          size="icon"
          aria-label="Back to recipes"
          data-testid="recipe-back"
          onClick={() => router.history.back()}
        >
          <ChevronLeft size={20} />
        </Button>

        <div className="flex items-center gap-2">
          {isShowingDeleteConfirm ? (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Are you sure?</span>
              <Button
                variant="outline"
                size="sm"
                data-testid="recipe-delete-cancel"
                onClick={() => setIsShowingDeleteConfirm(false)}
              >
                No
              </Button>
              <Button
                variant="destructive"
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
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label="Open recipe source link"
                  onClick={handleOpenLink}
                >
                  <Link2 size={16} />
                </Button>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label="More options"
                    data-testid="recipe-menu"
                  >
                    <MoreVertical size={16} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={8}>
                  <DropdownMenuItem
                    data-testid="recipe-rename"
                    onSelect={() => setIsEditNameOpen(true)}
                  >
                    Edit Recipe Name
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    data-testid="recipe-edit-ingredients"
                    onSelect={() => setIsEditIngredientsOpen(true)}
                  >
                    Edit Recipe
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    data-testid="recipe-delete"
                    onSelect={() => setIsShowingDeleteConfirm(true)}
                  >
                    Delete Recipe
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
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
