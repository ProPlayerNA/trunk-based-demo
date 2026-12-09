# trunk-based-demo

A working example of **trunk-based development (TBD) on GitHub**: short-lived branches, a protected `main`, feature flags, layered CI, security scanning, automatic labels and automated releases with **release-please**. Every piece was itself merged through this flow, so the [closed PRs](../../pulls?q=is%3Apr+is%3Aclosed) are the walkthrough.

## The flow

```mermaid
flowchart LR
  B["short-lived branch<br/>feat/… fix/…"] --> PR[pull request]
  PR --> L[labeler<br/>area/* type/*]
  PR --> C{required checks}
  C --> U[unit + 90% coverage]
  C --> I[integration]
  C --> T[pr-title<br/>Conventional Commit]
  C --> D[dependency-review]
  PR --> Q[CodeQL<br/>JS + workflows]
  C -->|all green: auto-merge| M[(main<br/>squash, linear)]
  M --> RP[release-please<br/>updates release PR]
  RP -->|merge release PR| R[tag vX.Y.Z<br/>GitHub release + CHANGELOG]
```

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
| Unit tests with ≥90% line coverage | required check `unit` |
| Real HTTP server tests | required check `integration` |
| PR title is a [Conventional Commit](https://www.conventionalcommits.org) | required check `pr-title` |
| No new vulnerable dependencies (moderate+) | required check `dependency-review` |
| Squash merges only, so history stays linear: one PR = one commit | ruleset + repo settings |
| Branches live less than a day; split bigger work behind a flag | team habit + PR template |
| Releases are tags cut from `main`, never branches | release-please |

## Daily loop

```bash
git switch main && git pull
git switch -c feat/short-thing        # the prefix sets the type/* label
# ...code + tests, commit as often as you like (it gets squashed)...
git push -u origin HEAD
gh pr create --fill --title "feat: short thing"
gh pr merge --auto --squash           # merges itself once CI is green
```

## Tests

| Suite | Where | What |
|---|---|---|
| Unit | `test/unit/` | Pure functions; Node's built-in runner and coverage, so no dependencies. Fails under 90% lines. |
| Integration | `test/integration/` | Boots the real server on a random port and tests it over HTTP. |

`npm test` runs both; `npm run test:unit` and `npm run test:integration` run one each.

## Security

| Layer | Tool |
|---|---|
| Code (SAST) | CodeQL `security-extended` on the JavaScript and on the workflows themselves (script-injection checks). Runs on PRs, on `main` and weekly. |
| New dependencies | `dependency-review` fails a PR that adds a moderate+ CVE |
| Existing dependencies and actions | Dependabot version + security updates, titled `ci(deps):` / `fix(deps):` |
| Supply chain | Every action is pinned to a commit SHA (Dependabot bumps the SHA and its `# vX.Y.Z` comment) |
| Least privilege | Workflow tokens are read-only by default and each job asks for what it needs; `persist-credentials: false` |
| Secrets | Secret scanning + push protection |
| Disclosure | [SECURITY.md](SECURITY.md) + private vulnerability reporting |

`pull_request_target` is deliberately avoided: GitHub restricts it on public repos by default.

## Labels

[`actions/labeler`](.github/labeler.yml) tags every PR:
- `area/app`, `area/tests`, `area/ci`, `area/docs` and `feature-flag`, from the files it changes
- `type/feature`, `type/fix`, `type/maintenance`, from the branch prefix

release-please adds `autorelease: pending` / `tagged` to its own PRs.

## Releases (release-please)

1. Each merge to `main` updates one open PR, **`chore(main): release x.y.z`**, with the next semantic version taken from the commit types (`feat` → minor, `fix` → patch, `feat!` → major) and a generated `CHANGELOG.md`.
2. Merge that PR when you want to ship. release-please tags `main` (`vX.Y.Z`) and publishes a GitHub release.

**Release PR and CI.** PRs opened with `GITHUB_TOKEN` never trigger workflows, and checks from a `workflow_dispatch` run aren't linked to the PR, so the ruleset would block the release PR. Two options:

- **Recommended:** a GitHub App with *Contents* and *Pull requests* read/write, installed on this repo. Set the repo variable `RELEASE_APP_CLIENT_ID` and the secret `RELEASE_APP_PRIVATE_KEY`; the release workflow then opens the PR as the app and CI runs normally.
- **Without an app:** close and reopen the release PR yourself. That counts as your event, so CI runs.

## Feature flags

Flags live in [`flags.json`](flags.json), which is reviewed in git like code. An environment variable overrides the default for one environment:

```bash
FLAG_PERSONALIZED_GREETING=true npm start   # on in this environment only
```

Each flag declares an `owner` and a `remove_by` date. After `remove_by`, `npm run check-flags` fails CI, so flags can't turn into permanent dead branches in the code.

The flag lifecycle took three small PRs (#1–#3):

1. **`feat: add personalized greeting behind flag`**: the new code path merged with the flag **off**. It's safe to deploy and tests cover both states.
2. **`feat: enable personalized greeting`**: a one-line flip. Roll back by reverting it, or by setting `FLAG_…=false` in the environment.
3. **`refactor: remove personalized_greeting flag`**: deletes the flag and the old path.

This repo's flags are deliberately tiny. When you need per-user targeting or percentage rollouts, keep the `isEnabled()` call sites and switch to an [OpenFeature](https://openfeature.dev) provider.

## Setup (once per repo)

```bash
scripts/setup-repo.sh OWNER/trunk-based-demo
```

The script is idempotent. It sets:
- squash-only merges, branch auto-delete and auto-merge
- the [ruleset](.github/rulesets/main.json)
- read-only workflow tokens, and lets Actions open PRs (needed by release-please without an app)
- secret scanning, push protection, Dependabot alerts and fixes, and private vulnerability reporting

On a personal account rulesets need a public repo, and merge queues need an organization repo. CI already listens for `merge_group`.

Run locally: `npm test`, `npm start`, then `curl 'localhost:3000/?name=Ada'`.
