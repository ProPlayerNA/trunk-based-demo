# trunk-based-demo

A working example of **trunk-based development (TBD) on GitHub** with **feature flags**. It uses GitHub Flow mechanics (branch → PR → squash-merge) with the TBD rules that make it fast and safe.

## Why TBD in 2026

- **The research backs it.** DORA keeps finding that elite teams keep ≤3 short-lived branches, merge to trunk at least daily, and have no code freezes.
- **AI-assisted coding.** Agents open a lot of PRs, so small, frequent merges keep each review manageable and conflicts rare.
- **GitHub now supports it directly.** Rulesets, required checks, auto-merge and merge queues let `main` take many merges a day without breaking.
- **Feature flags separate deploy from release.** Unfinished code ships to `main` switched off, so no branch has to live for weeks.

Choose Git Flow (`develop` / `release/*`) only when you ship several supported versions at once, such as installed software, app-store builds or LTS SDKs.

## The rules

| Rule | Enforced by |
|---|---|
| `main` is the only long-lived branch and is always deployable | ruleset: no deletion, no force-push |
| Every change goes through a PR | ruleset: `pull_request` |
| CI must pass: unit tests (≥90% coverage), integration tests, flag hygiene | ruleset: required checks `unit`, `integration`, `pr-title` |
| Squash merges only, so history stays linear: one PR = one commit | ruleset + repo settings |
| PR title is a [Conventional Commit](https://www.conventionalcommits.org) | `pr-title` job |
| Branches live less than a day; split bigger work behind a flag | team habit + PR template |
| Branches are deleted after merge | repo setting |
| Releases are tags cut from `main`, never branches | `release` workflow |

## Daily loop

```bash
git switch main && git pull
git switch -c feat/short-thing        # small scope, hours not days
# ...code + tests, commit as often as you like (it gets squashed)...
git push -u origin HEAD
gh pr create --fill --title "feat: short thing"
gh pr merge --auto --squash           # merges itself once CI is green
```

## Feature flags

Flags live in [`flags.json`](flags.json), which is reviewed in git like code. An environment variable overrides the default for one environment:

```bash
FLAG_PERSONALIZED_GREETING=true npm start   # on in this environment only
```

Each flag declares an `owner` and a `remove_by` date. After `remove_by`, `npm run check-flags` fails CI, so flags can't turn into permanent dead branches in the code.

### Flag lifecycle: three small PRs

The git history of this repo shows these steps:

1. **`feat: add personalized greeting behind flag`** — the new code path is merged with the flag **off**. It's safe to deploy because nothing changes for users, and tests cover both states.
2. **`feat: enable personalized greeting`** — flip `enabled: true`. Roll back by reverting this one-line PR, or by setting `FLAG_…=false` in the environment.
3. **`refactor: remove personalized_greeting flag`** — delete the flag and the old code path. The feature is now just code.

This repo's flags are deliberately tiny: a JSON file plus env overrides. When you need per-user targeting, percentage rollouts or runtime toggles without a deploy, keep the same `isEnabled()` call sites and move to an [OpenFeature](https://openfeature.dev) provider (flagd, LaunchDarkly, Unleash, …).

## Releasing

Run **Actions → release → Run workflow** with a version such as `v1.0.0`. It tags the current `main` and publishes release notes generated from the squash commits. To hotfix, fix forward on `main` and cut a new tag.

## Setup (once per repo)

```bash
scripts/setup-repo.sh OWNER/trunk-based-demo
```

This sets squash-only merges, the PR title as the commit subject, auto-delete of merged branches and auto-merge, and applies [the ruleset](.github/rulesets/main.json). On a personal (non-org) account rulesets need a public repo, and merge queues need an organization repo. CI already listens for `merge_group`, so you can turn the queue on later.

Run locally: `npm test` (unit + integration), `npm start`, then `curl 'localhost:3000/?name=Ada'`.
