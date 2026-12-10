# Issue tracker: GitHub Issues

Build tickets live as GitHub issues on [GeordiD/heirloom](https://github.com/GeordiD/heirloom/issues). Use the `gh` CLI. Specs stay as markdown under `docs/plans/`.

## Conventions

- Specs live in `docs/plans/<name>.md` (e.g. `docs/plans/mantine-migration.md`).
- One issue per build ticket, never a single combined issue. The issue number is the ticket id.
- Every ticket carries two labels: its feature (e.g. `mantine`) and its triage role from `triage-labels.md`. Create a missing label with `gh label create`.
- The body opens with a link to the spec, then the ticket: **What to build**, a `**Blocked by:** #N, #M` line (or `None`), and a checklist of acceptance criteria.
- **Blocking**: record each blocker both in the body line and as a GitHub dependency, which needs the blocker's internal id, not its number:

  ```sh
  id=$(gh api repos/GeordiD/heirloom/issues/<blocker> --jq .id)
  gh api -X POST repos/GeordiD/heirloom/issues/<n>/dependencies/blocked_by -F issue_id=$id
  ```

  A ticket is unblocked when every blocker is closed.

- **Claim**: assign the issue (`gh issue edit <n> --add-assignee @me`) before starting work. Unassigned means unclaimed.
- Comments and conversation history go in issue comments.
- **Closing**: tick the checklist, then close with a resolution comment saying what was done and what's left: `gh issue close <n> --reason completed --comment "<resolution>"`. A PR that finishes a ticket says `Closes #<n>` in its body.

## When a skill says "publish to the issue tracker"

`gh issue create --title "<title>" --label <feature> --label <triage> --body-file <file>`, then add the blocking dependencies. Ask for the feature label if it isn't obvious from the spec.

## When a skill says "fetch the relevant ticket"

`gh issue view <n> --comments`. The user normally passes the issue number or URL. To list available work: `gh issue list --label <feature> --state open`, then skip blocked and assigned issues.
