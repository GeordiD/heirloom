import { getApiClient } from '#/server/api-client';
import { Page } from '#/components/Page';
import { cn } from '#/lib/utils';
import { AddShoppingListItemModal } from '#/components/shopping-list/AddShoppingListItemModal';
import { Button } from '#/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu';
import type { ShoppingList } from '@heirloom/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { Check, MoreVertical, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { parseResponse } from 'hono/client';

const shoppingListQueryOptions = {
  queryKey: ['shopping-list'] as const,
  queryFn: () => parseResponse(getApiClient().api.v1['shopping-list'].$get()),
};

export const Route = createFileRoute('/_footer/list/')({
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(shoppingListQueryOptions),
  component: ShoppingListPage,
});

function ShoppingListPage() {
  const queryClient = useQueryClient();
  const { data: shoppingList, isPending, error } = useQuery(shoppingListQueryOptions);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  const addMutation = useMutation({
    mutationFn: (ingredientText: string) =>
      parseResponse(
        getApiClient().api.v1['shopping-list'].items.$post({ json: { ingredientText } }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shopping-list'] }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, checked }: { id: number; checked: boolean }) =>
      parseResponse(
        getApiClient().api.v1['shopping-list'].items[':id'].$patch({
          param: { id: String(id) },
          json: { checked },
        }),
      ),
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: ['shopping-list'] });
      const previous = queryClient.getQueryData<ShoppingList | null>(['shopping-list']);
      queryClient.setQueryData<ShoppingList | null>(['shopping-list'], (old) => {
        if (!old) return old;
        return {
          ...old,
          items: old.items.map((item) =>
            item.id === vars.id ? { ...item, checked: vars.checked } : item,
          ),
        };
      });
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(['shopping-list'], context.previous);
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      parseResponse(
        getApiClient().api.v1['shopping-list'].items[':id'].$delete({
          param: { id: String(id) },
        }),
      ),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['shopping-list'] });
      const previous = queryClient.getQueryData<ShoppingList | null>(['shopping-list']);
      queryClient.setQueryData<ShoppingList | null>(['shopping-list'], (old) => {
        if (!old) return old;
        return { ...old, items: old.items.filter((item) => item.id !== id) };
      });
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(['shopping-list'], context.previous);
      }
    },
  });

  const items = shoppingList?.items ?? [];

  return (
    <>
      <Page
        title="Shopping List"
        actions={
          isEditMode ? (
            <Button
              variant="secondary"
              size="icon"
              aria-label="Done editing"
              data-testid="shopping-done"
              onClick={() => setIsEditMode(false)}
            >
              <Check size={20} />
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Add item"
                data-testid="shopping-add"
                onClick={() => setIsAddOpen(true)}
              >
                <Plus size={20} />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label="More options"
                    data-testid="shopping-menu"
                  >
                    <MoreVertical size={20} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={8}>
                  <DropdownMenuItem
                    data-testid="shopping-edit"
                    onSelect={() => setIsEditMode(true)}
                  >
                    Edit list
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )
        }
      >
        {isPending && !shoppingList ? (
          <div className="flex justify-center py-12">
            <div className="text-muted-foreground">Loading shopping list...</div>
          </div>
        ) : error && !shoppingList ? (
          <div className="py-12 text-center text-destructive">
            <p>Failed to load shopping list. Please try again later.</p>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-muted-foreground text-lg">No items in your shopping list</p>
            <Button className="mt-4" asChild>
              <Link to="/">Go to Meal Plan</Link>
            </Button>
          </div>
        ) : (
          <ul>
            {items.map((item) => (
              <li
                key={item.id}
                data-testid="shopping-item"
                className={cn(
                  'flex items-center gap-2 transition-opacity',
                  item.checked && 'opacity-50',
                )}
              >
                <button
                  type="button"
                  aria-pressed={item.checked}
                  data-testid="shopping-item-toggle"
                  className="flex min-w-0 flex-1 items-start gap-3 py-2.5 text-left"
                  onClick={() => toggleMutation.mutate({ id: item.id, checked: !item.checked })}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                      item.checked
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-muted-foreground/40',
                    )}
                  >
                    {item.checked && <Check size={16} strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-foreground', item.checked && 'line-through')}>
                      {item.ingredientText}
                    </span>
                    {(item.recipeName ?? item.mealCustomText) && (
                      <span className="mt-0.5 block text-sm text-muted-foreground">
                        {item.recipeName ?? item.mealCustomText}
                      </span>
                    )}
                  </span>
                </button>

                {isEditMode && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Delete item"
                    data-testid="shopping-item-delete"
                    className="text-destructive hover:text-destructive"
                    onClick={() => deleteMutation.mutate(item.id)}
                  >
                    <Trash2 size={18} />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Page>

      <AddShoppingListItemModal
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onAdd={async (ingredientText) => {
          await addMutation.mutateAsync(ingredientText);
        }}
      />
    </>
  );
}
