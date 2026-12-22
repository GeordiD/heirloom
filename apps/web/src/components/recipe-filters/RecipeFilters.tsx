import type { RecipeSummary } from '@heirloom/api';
import { Badge, Button, Popover, Select, Switch, TextInput } from '@mantine/core';
import { Search, SlidersHorizontal } from 'lucide-react';
import type { RecipeFilterState } from './filterRecipes';

interface Props {
  /** The unfiltered recipes, which the filter options come from. */
  recipes: RecipeSummary[];
  value: RecipeFilterState;
  onChange: (value: RecipeFilterState) => void;
}

// A constant, because Mantine's prop type rejects data attributes in an inline object.
const clearCuisineProps = { title: 'Clear cuisine', 'data-testid': 'recipe-filter-cuisine-clear' };

export function RecipeFilters({ recipes, value, onChange }: Props) {
  const cuisines = [...new Set(recipes.flatMap((recipe) => recipe.cuisine || []))].sort((a, b) =>
    a.localeCompare(b),
  );
  const activeMenuFilters = [value.cuisine, value.includeArchived].filter(Boolean).length;

  return (
    <div className="flex gap-2">
      {/* Only focus traps read data-autofocus, so this focuses the search in modals alone. */}
      <TextInput
        type="search"
        placeholder="Search recipes..."
        aria-label="Search recipes"
        leftSection={<Search size={16} />}
        data-autofocus
        data-testid="recipe-search"
        className="min-w-0 flex-1"
        value={value.search}
        onChange={(e) => onChange({ ...value, search: e.target.value })}
      />

      <Popover position="bottom-end" width={256} shadow="md" trapFocus returnFocus>
        <Popover.Target>
          <Button
            variant="default"
            leftSection={<SlidersHorizontal size={16} />}
            rightSection={
              activeMenuFilters > 0 && (
                <Badge size="sm" circle data-testid="recipe-filters-count">
                  {activeMenuFilters}
                </Badge>
              )
            }
            data-testid="recipe-filters"
          >
            Filters
          </Button>
        </Popover.Target>
        <Popover.Dropdown className="flex flex-col gap-3">
          <Select
            label="Cuisine"
            placeholder="Any cuisine"
            data={cuisines}
            value={value.cuisine}
            onChange={(cuisine) => onChange({ ...value, cuisine })}
            clearable
            clearButtonProps={clearCuisineProps}
            // A portaled list would count as a click outside and close the popover.
            comboboxProps={{ withinPortal: false }}
            data-testid="recipe-filter-cuisine"
          />
          <Switch
            label="Include archived"
            checked={value.includeArchived}
            onChange={(e) => onChange({ ...value, includeArchived: e.target.checked })}
            data-testid="recipe-filter-archived"
          />
        </Popover.Dropdown>
      </Popover>
    </div>
  );
}
