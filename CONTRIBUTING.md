# Contributing

## Before starting any work

Make sure the active branch is up to date before editing anything.

**New task:** update `main`, then branch from it.

```bash
git fetch origin
git switch main
git pull --ff-only origin main
git switch -c <type>/<short-task-description>
```

**Existing branch:** just take the latest pull of that branch. Do not merge or rebase `main` into it.

```bash
git pull
```

If the update fails (local changes in the way, diverged history), stop and sort that out first. Never discard work to get up to date.

## Branches

- `main` is the only long-lived branch and stays deployable.
- All new work starts from the latest `main` and returns to it through a pull request.
- Name branches `<type>/<short-task-description>`, lowercase and hyphen-separated.
- Do not put tool, agent or author names (such as `cursor`) or random ID suffixes in branch names.

| Type | Use for | Example |
| --- | --- | --- |
| `feat/` | New user-facing behavior | `feat/csv-statement-export` |
| `fix/` | Bug fixes | `fix/mobile-footer-overlap` |
| `refactor/` | Restructuring with no behavior change | `refactor/expense-form-state` |
| `perf/` | Speed or load-time work | `perf/daily-view-first-load` |
| `docs/` | Documentation only | `docs/branching-strategy` |
| `chore/` | Dependencies, config and tooling | `chore/upgrade-next` |

## Commits and pull requests

- Keep one task per branch and pull request.
- Write commit subjects as short, imperative sentences, such as "Add CSV statement export".
- Before opening a pull request, run `npm run build` and `npx tsc --noEmit`.
- For UI changes, include screenshots of mobile and desktop in light and dark.
- Merge with a merge commit.
- Keep branches short-lived and delete them after merge.
