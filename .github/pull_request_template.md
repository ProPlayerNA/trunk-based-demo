## What & why

<!-- One small change. If this branch is older than a day, split it. -->

## Checklist

- [ ] Title is a Conventional Commit (`feat:`, `fix:`, `refactor:`, `chore:` …) — it becomes the squash commit
- [ ] Safe to deploy on merge: unfinished behaviour is behind a flag in `flags.json` (default **off**)
- [ ] New flag has an `owner` and a `remove_by` date
- [ ] Tests cover both flag states
