# trunk-based-demo

A working example of **trunk-based development (TBD) on GitHub**: short-lived branches, a protected `main`, feature flags, layered CI, security scanning, automatic labels and automated releases with **release-please**. Every piece was itself merged through this flow, so the [closed PRs](../../pulls?q=is%3Apr+is%3Aclosed) are the walkthrough.

**Jump to:** [Feature flags](#feature-flags) · [When `main` is broken](#when-main-is-broken) · [Releases](#releases-release-please) · [Security](#security)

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
| Existing dependencies and actions | Renovate version + security updates, titled `ci(deps):` / `fix(deps):` |
| Supply chain | Every action is pinned to a commit SHA (Renovate bumps the SHA and its `# vX.Y.Z` comment) |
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

Trunk-based development means unfinished work merges to `main` every day. Feature flags keep that work **deployed but switched off** until it's ready, so *merging* and *releasing* become separate decisions.

### How they work here

```
flags.json (default, in git) ──► isEnabled('name') ◄── FLAG_NAME env var (per-environment override)
```

- [`flags.json`](flags.json) holds each flag's **default**. Changing it is a PR, so every release decision is reviewed, tested and revertable.
- [`isEnabled(name)`](src/flags.js) returns the default unless an environment variable `FLAG_<NAME>` is set to `true` or `false`. The override lets you turn a feature on in staging only, or switch it off in one environment without a code change.
- An **unknown flag name throws**, so a typo fails loudly in tests instead of silently staying off.
- Each flag has an **`owner`** and a **`remove_by`** date. `npm run check-flags` runs in CI and fails once a date has passed, which forces cleanup.

```json
{
  "new_checkout": {
    "enabled": false,
    "owner": "@your-handle",
    "remove_by": "2027-03-31",
    "description": "One-page checkout replacing the 3-step flow."
  }
}
```

```js
import { isEnabled } from './flags.js';

if (isEnabled('new_checkout')) return renderOnePageCheckout();
return renderLegacyCheckout();
```

```bash
FLAG_NEW_CHECKOUT=true npm start    # try it locally or in one environment
```

### Lifecycle of a flag: three or more small PRs

| PR | Title | What changes | Risk |
|---|---|---|---|
| 1…n | `feat: add X behind flag` | Flag added with `enabled: false`; the new code path is built across as many small PRs as it takes | None. Users see no change |
| n+1 | `feat: enable X` | `enabled: true`. This is the release | Low. Roll back by reverting this one-line PR, or set `FLAG_X=false` |
| n+2 | `refactor: remove X flag` | Delete the flag, the `if`, and the old path | None |

PRs #1–#3 in this repo did exactly this for `personalized_greeting`.

### Rules

- **Default off.** A new flag is always merged with `enabled: false`.
- **Test both states.** Pass the override into the function under test (`greet(name, { FLAG_X: 'true' })`) rather than mutating global state. See [the greet tests from PR #1](../../blob/975d23d/test/greet.test.js).
- **One flag, one decision.** Don't nest flags or reuse one for unrelated features.
- **Flags are debt.** Choose a `remove_by` within weeks, not quarters. If the check fails, remove the flag; extend the date only with a reason in the PR.
- **Release toggles only.** For per-user targeting, percentage rollouts, A/B tests or runtime switches without a deploy, keep the `isEnabled()` call sites and switch to an [OpenFeature](https://openfeature.dev) provider (flagd, LaunchDarkly, Unleash, …).

## When `main` is broken

`main` must always be deployable, so a red `main` is the team's top priority: **stop the line, restore green, then fix properly.** Reverting first is the default. It's quick, mechanical and safe, and the real fix can then be made calmly in a normal PR.

### 1. Notice and announce

- The `ci` run on `main` fails, or a deploy or alert shows a regression.
- Tell the team that `main` is red and that you're on it. Nobody merges unrelated PRs until it's green: auto-merge PRs would land on a broken base.

### 2. Find the culprit

```bash
gh run list --branch main --workflow ci --limit 5    # first red run = first bad commit
git log --oneline -5                                  # one squash commit per PR → the PR number is in the title
```

Because every PR is a single squash commit, the bad commit *is* the bad PR.

### 3. Restore green. Pick the fastest safe option

| Situation | Action |
|---|---|
| The change is behind a flag | **Turn the flag off.** Set `FLAG_X=false` in the affected environment immediately, then open a PR flipping the default. |
| Anything else (the default) | **Revert the PR:** `gh pr revert <N> --title 'fix: revert "<original title>"'`, then `gh pr merge --auto --squash`. |
| The fix is obvious and small (minutes, not hours) | **Fix forward** in a normal `fix:` PR. If it isn't green within ~15 minutes, revert instead. |
| CI failed but the code is fine (flaky test, runner outage) | Re-run the failed jobs: `gh run rerun <run-id> --failed`. Then open an issue for the flaky test. Don't ignore it. |

Revert title format: `gh pr revert` defaults to `Revert "…"`, which fails `pr-title`. A `fix: revert "…"` title passes, and release-please puts it in the changelog as a patch.

### 4. Never

- **Never push to `main` directly or force-push.** The ruleset blocks both. Reverts go through a PR and CI like everything else, because a broken revert just breaks `main` twice.
- **Don't disable required checks** to get a fix in. If a check itself is wrong, fix the check in a PR.
- **Don't "fix it on a branch" and keep merging other work** on top of a red `main`.

### 5. If a broken version was already released

1. Revert or fix on `main` as above. The `fix:` title makes release-please propose a patch version (e.g. `1.2.1`).
2. Merge the release PR to ship it. Every release is a tag on `main`, so there are no release branches to patch.
3. If you can't wait for that, redeploy the previous tag (`v1.2.0`) while the fix goes through.

### 6. Afterwards

- Add the test that would have caught it. It goes in the fix PR, not in a "later" ticket.
- If it got past CI, ask why: is a check missing, too slow, or flaky? Prevention belongs in the pipeline, not in reminders.
- Short, blameless write-up for anything that reached users.

## Migrating another repo (Claude Code skill)

[`.claude/skills/gitflow-to-tbd`](.claude/skills/gitflow-to-tbd/SKILL.md) is a Claude Code skill that moves a repo from Git Flow (dev/alpha/beta branches, back-merges, semantic-release) to the setup in this repo: protected main, `ci-ok`, release-please, pre-releases from tags, and gated publish or deploy. It works for Python libraries and for deployed applications, and ships the templates it copies.

It's available automatically when Claude Code runs in this repo. To use it in other repos, link it into your user skills:

```bash
ln -s "$PWD/.claude/skills/gitflow-to-tbd" ~/.claude/skills/gitflow-to-tbd
```

Then, in the repo to migrate, ask Claude to "move this repo to trunk-based development" or type `/gitflow-to-tbd`.

## Setup (once per repo)

```bash
scripts/setup-repo.sh OWNER/trunk-based-demo
```

The script is idempotent. It sets:
- squash-only merges, branch auto-delete and auto-merge
- the [ruleset](.github/rulesets/main.json)
- read-only workflow tokens, and lets Actions open PRs (needed by release-please without an app)
- secret scanning, push protection, vulnerability alerts (read by Renovate), and private vulnerability reporting

On a personal account rulesets need a public repo, and merge queues need an organization repo. CI already listens for `merge_group`.

Run locally: `npm test`, `npm start`, then `curl 'localhost:3000/?name=Ada'`.
