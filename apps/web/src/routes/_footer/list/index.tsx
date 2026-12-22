import { getApiClient } from '#/server/api-client';
import { Page } from '#/components/Page';
import { clsx } from 'clsx';
import { AddShoppingListItemModal } from '#/components/shopping-list/AddShoppingListItemModal';
import type { ShoppingList } from '@heirloom/api';
import { ActionIcon, Button, Menu } from '@mantine/core';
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
            <ActionIcon
              variant="light"
              color="gray"
              size="lg"
              aria-label="Done editing"
              data-testid="shopping-done"
              onClick={() => setIsEditMode(false)}
            >
              <Check size={20} />
            </ActionIcon>
          ) : (
            <>
              <ActionIcon
                variant="light"
                color="gray"
                size="lg"
                aria-label="Add item"
                data-testid="shopping-add"
                onClick={() => setIsAddOpen(true)}
              >
                <Plus size={20} />
              </ActionIcon>
              <Menu position="bottom-end" offset={8}>
                <Menu.Target>
                  <ActionIcon
                    variant="light"
                    color="gray"
                    size="lg"
                    aria-label="More options"
                    data-testid="shopping-menu"
                  >
                    <MoreVertical size={20} />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item data-testid="shopping-edit" onClick={() => setIsEditMode(true)}>
                    Edit list
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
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
            <Button className="mt-4" component={Link} to="/">
              Go to Meal Plan
            </Button>
          </div>
        ) : (
          <ul>
            {items.map((item) => (
              <li
                key={item.id}
                data-testid="shopping-item"
                className={clsx(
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
                    className={clsx(
                      'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                      item.checked
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-muted-foreground/40',
                    )}
                  >
                    {item.checked && <Check size={16} strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={clsx('block text-foreground', item.checked && 'line-through')}>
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
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    aria-label="Delete item"
                    data-testid="shopping-item-delete"
                    onClick={() => deleteMutation.mutate(item.id)}
                  >
                    <Trash2 size={18} />
                  </ActionIcon>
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
