# Recipe organization

Archive, favorites, course and tags for recipes, so the recipe list and the meal plan picker show what we're likely to cook. Tickets are GitHub issues labeled `recipe-organization`.

## Goal

The recipe list is a flat, newest-first list where the only label is a free-text cuisine. We want to:

- hide recipes we're unlikely to pick again without deleting them (archive),
- surface our staples (favorites),
- tell an entree from a side or dessert at a glance (course),
- group recipes by what they are and when we'd make them (tags),
- and find them by all of these in both the recipe list and the meal plan picker.

## Decisions

### Archive

- A recipe has a nullable `archivedAt` timestamp. Archive and unarchive live in the recipe page's ⋮ menu. An archived recipe's page shows an "Archived" badge.
- Archived recipes are hidden from the recipe list and the meal plan picker unless the "Include archived" filter is on. Their pages stay reachable by URL.
- Archiving doesn't touch existing meal plans or shopping lists. Delete is unchanged and separate.

### Favorites

- A recipe has an `isFavorite` boolean, shared by the household (recipes aren't per-user).
- Star or unstar a recipe from its page header. Cards show a display-only star on favorites.
- Sort order doesn't change. Favorites are found with the Favorites filter, which is always visible next to search.

### Course

- One course per recipe, or none: `entree`, `side`, `dessert`, `drink`. Stored as a Postgres enum `recipe_course`.
- Sauces, dressings and dips count as sides.
- Breakfast is a tag, not a course: a breakfast casserole is an entree.
- In code and UI it's called **course**, because `meal_type` already means the lunch/dinner slot of a meal plan.

### Tags

- Tags come from one shared list. A recipe has any number of them, through a `recipe_tags` join table.
- Tag names are trimmed and lowercased on save, and unique. The editor autocompletes existing tags and can create new ones.
- Unused tags stay in the list. There is no screen to rename, merge or delete tags for now.
- A migration seeds the starter set below. The e2e reset truncates every table, so the test fixtures re-insert the tags.

#### Starter set

| Group    | Tags                                          |
| -------- | --------------------------------------------- |
| Dish     | soup, salad, pasta, bowl, stir-fry, casserole |
| Method   | grill, slow cooker, instant pot               |
| Occasion | lunch, party, snack, breakfast                |
| Protein  | chicken, beef, pork, seafood, vegetarian      |

Groups are only for reading this list; tags have no group in the data.

### Cuisine

- Stays a single free-text field. It becomes editable and is shown less prominently than course and tags.

### Editing

- One "Edit details" modal, opened from the ⋮ menu and by tapping the course or tags on the recipe page, edits course, tags and cuisine.
- `PATCH /api/v1/recipes/:id` becomes a partial update of name, course, cuisine, tags (by name), favorite and archived state. The server creates tags it doesn't know yet.

### Auto-tagging

- URL, photo and file imports also extract a course and up to 4 tags.
- The parser picks tags only from the existing list: the extraction schema's tag field is an enum built from the tags table at import time. It never creates tags.
- Results save without a review step. You fix them with "Edit details".
- Manually added recipes get no auto-tagging. Existing recipes are not backfilled; we tag them by hand.

### Filtering

- A shared `RecipeFilters` component is used by both the recipe list and the meal plan picker. It has search, a Favorites toggle, course chips, and a Filters menu with tags, cuisine and "Include archived".
- Filter state lives in the component's parent and resets when you leave the screen.
- Filtering is a shared pure function over the already-loaded recipe list. The API still returns every non-deleted recipe, including archived ones.
- Search matches name, cuisine and tag names. Multiple tags match recipes that have all of them. Multiple course chips match any of them.

## Process

- Blocked by the Mantine project: work starts on `main` once `mantine` has merged.
- Each ticket ships its own e2e coverage and extends the fixtures it needs. Acceptance criteria include `vp check`, `vp test` and `vp run test:e2e` passing.

## Tickets

| Issue | Ticket                             | Blocked by |
| ----- | ---------------------------------- | ---------- |
| TBD   | Shared recipe filter bar           | #7         |
| TBD   | Archive recipes                    | filter bar |
| TBD   | Favorite recipes                   | filter bar |
| TBD   | Recipe course and editable cuisine | filter bar |
| TBD   | Recipe tags                        | course     |
| TBD   | Auto-tag course and tags on import | tags       |

## Follow-ups

- **Tag suggestions:** let the parser also suggest tags that don't exist. They go to a separate `recipe_tag_suggestions` table (recipe + suggested name), not onto the recipe. We review the most common suggestions now and then and promote the ones we want to real tags. Not part of the MVP.
