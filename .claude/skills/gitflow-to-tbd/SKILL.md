---
name: gitflow-to-tbd
description: Migrate a GitHub repo from Git Flow (long-lived dev/develop, alpha, beta branches, dev→main promotion, back-merges, semantic-release on every push) to trunk-based development with short-lived PRs, a protected main, one required check, release-please release PRs, tag-based pre-releases and approval-gated publish/deploy. Use for "move this repo to TBD", "get rid of the dev branch", "replace semantic-release with release-please", "set up trunk-based development", or when applying the TBD setup to another project. Works for Python libraries and for deployed applications.
---

# Git Flow → trunk-based development

Goal: one long-lived branch (`main`). Everything merges to it through short PRs that pass one required check. Releases happen when someone merges the release PR, not on every push. Prod is identified by tags and deployment records, not by a branch.

Templates are in `templates/` next to this file. Copy them, then adapt names, commands and versions. Before you copy action SHAs, look up the current release of each action and pin its commit SHA.

| Template | Goes to | Purpose |
|---|---|---|
| `ci.yml` | `.github/workflows/ci.yml` | PR checks, `pr-title`, the `ci-ok` roll-up |
| `ruleset-main.json` | `.github/rulesets/main.json` | protection for main, applied by setup-repo.sh |
| `setup-repo.sh` | `scripts/setup-repo.sh` | merge settings, ruleset, security, environments |
| `release-please-config.json` | repo root | release type, tag format, changelog sections |
| `release-library.yml` | `.github/workflows/release.yml` | library: release PR → tag → build → PyPI |
| `deliver-app.yml` | `.github/workflows/deliver.yml` | app: image per SHA → dev → release PR → gated prod |
| `dependabot.yml` | `.github/dependabot.yml` | bumps with Conventional Commit prefixes |

Working reference implementations: github.com/ProPlayerNA/trunk-based-python-demo (library) and github.com/ProPlayerNA/trunk-based-app-demo (application).

## Target state (what "done" means)

- Default branch is `main`. `dev`/`develop`, `alpha`, `beta` are gone. So are the dev→main promotion and the back-merge workflows.
- A ruleset on `main` requires: a PR, squash merges only, linear history, review threads resolved, no force-push or deletion, and the single status check `ci-ok`. Nobody is in the bypass list.
- CI runs on `pull_request` and on `push: main`. All jobs feed into a `ci-ok` roll-up job.
- PR titles are Conventional Commits, enforced by a check, because the squash commit takes the PR title and release-please reads it.
- release-please keeps one open release PR. Merging it creates the tag, the GitHub Release and the CHANGELOG entry, then publishes (library) or deploys to prod after approval (application).
- Pre-releases are tags cut from `main` with a `Release-As:` trailer, not branches.
- Publishing or deploying to prod uses a GitHub Environment restricted to `main`, with a required reviewer where a human gate is wanted, and OIDC rather than stored keys.

## Step 1: survey the repo (read only)

Find everything that names the old branches or the old release tool:

```bash
gh repo view --json defaultBranchRef,visibility,isInOrganization
git branch -r
grep -rnE "\b(dev|develop|alpha|beta)\b" .github/ --include=*.yml --include=*.yaml
ls .releaserc* release.config.* 2>/dev/null; grep -n "semantic_release\|semantic-release" pyproject.toml package.json 2>/dev/null
gh api repos/{owner}/{repo}/rulesets
for b in main dev develop alpha beta; do gh api repos/{owner}/{repo}/branches/$b/protection >/dev/null 2>&1 && echo "classic protection on $b"; done
git tag --sort=-creatordate | head -5; gh release list -L 5
gh pr list --base dev; gh pr list --base develop
```

Write down the following:
- The current released version (latest `vX.Y.Z` tag) and whether it has a GitHub Release.
- Where the version lives in code: `pyproject.toml` `version`, a `__version__` variable, `version.txt`, or `package.json`.
- Every workflow trigger on `dev`, `alpha` or `beta`. The back-merge job. The semantic-release config, including any `version_variables`/`version_toml`.
- The publish or deploy jobs and the secrets they use.
- Open PRs targeting dev.
- Plan limits: rulesets on a **private** repo need GitHub Pro, Team or Enterprise. Merge queues need an organization repo.

Show the user this inventory and the plan before you change anything.

## Step 2: drain and freeze the old branches

1. Make sure `dev` contains `main`. If the last back-merge is missing, merge `main` into `dev` first.
2. Decide what happens to unreleased work on `dev`. Normally you merge `dev` into `main` one last time, with a merge commit, so semantic-release history stays intact.
3. Make `main` the default branch: `gh repo edit --default-branch main`.
4. Retarget open PRs: `gh pr edit <n> --base main`.
5. Delete `dev`, `alpha` and `beta` only after the first release from `main` works. Ask the user first. If they want history kept, tag the tips first (`git tag archive/dev origin/dev`).

## Step 3: replace semantic-release with release-please

1. Remove `.releaserc*` / `release.config.*`, the `[tool.semantic_release]` table, the `semantic-release` dependency, the back-merge workflow, and the semantic-release workflow steps.
2. Add `release-please-config.json` from `templates/release-please-config.json`. Pick the `release-type`:
   - `python`: bumps `pyproject.toml` `version`.
   - `simple`: bumps `version.txt`, which suits apps.
   - `node`: bumps `package.json`.
   - Static version in another file, such as `__version__ = "1.2.3"`: add it to `extra-files` and put `# x-release-please-version` on that line.
   - Better for Python: make the version dynamic. With hatchling, use `dynamic = ["version"]` plus `[tool.hatch.version] path = ...`, so `uv.lock` never holds the project version and `--locked` CI doesn't break on release PRs.
3. Add `.release-please-manifest.json` containing the **current released version**: `{ ".": "X.Y.Z" }`.
4. Make sure the latest `vX.Y.Z` tag has a GitHub Release; create one if not (`gh release create vX.Y.Z --notes "..."`). release-please starts from the last release. Without one, it opens a release PR for the whole history.
5. Keep the tag format the same as semantic-release used. With `"include-component-in-tag": false`, tags are `vX.Y.Z`, which is semantic-release's default.
6. Add the release workflow from `templates/release-library.yml` (library) or `templates/deliver-app.yml` (application).

## Step 4: CI and the required check

- Add or merge in `templates/ci.yml`. The repo's own lint and test jobs go where the template marks them. Keep `pr-title` and `ci-ok`.
- Every job that must pass goes into `ci-ok`'s `needs:`. Only `ci-ok` is required in the ruleset, so renaming jobs or changing the test matrix never needs a ruleset edit.
- Triggers are `pull_request` plus `push: branches: [main]`. Add `merge_group` if the repo is in an organization and uses a merge queue.
- Tests worth having before the dev buffer disappears:
  - Unit tests with a coverage gate.
  - **Libraries:** integration tests against the **built wheel** installed in a clean environment, on the oldest and newest supported Python.
  - **Applications:** build the container image and smoke-test it.

## Step 5: protect main and configure the repo

1. Copy `templates/ruleset-main.json` to `.github/rulesets/main.json`. Keeping it in the repo puts protection changes through review.
2. Copy `templates/setup-repo.sh` to `scripts/setup-repo.sh`. Adjust the environment names, then run it after CI has gone green once on `main`. The `ci-ok` check name has to exist before it's required.
3. The script sets:
   - squash-only merges, with the PR title as the commit subject;
   - automatic deletion of merged branches and auto-merge;
   - read-only workflow tokens by default;
   - secret scanning with push protection, Dependabot alerts and Dependabot security fixes;
   - the ruleset;
   - the environments.
4. Point Dependabot's commit prefixes at Conventional Commit types (`templates/dependabot.yml`), so a runtime dependency bump becomes `fix(deps)` and makes a patch release, while dev dependencies and Actions bumps make no release.

## Step 6: publish (library) or deploy (application)

**Library (`templates/release-library.yml`):**
- When a release is created, check out the tag, build, and check that the wheel version equals the tag (compared as PEP 440).
- Publish from the `pypi` environment using Trusted Publishing (`id-token: write`, no token secret).
- Leave the publish step as a dry run until the user has registered the trusted publisher on PyPI.

**Application (`templates/deliver-app.yml`):**
- Build **one** image per commit, tagged with the full SHA, and push it.
- Deploy it to dev on every merge.
- Deploy the **same** image to prod only when release-please created a release, in a `prod` environment with a required reviewer.
- Put the release and prod jobs in the **same workflow**: a release created with `GITHUB_TOKEN` does not trigger other workflows.
- `workflow_dispatch` on a feature branch lets a developer put their branch on dev before a PR. The next merge to main takes dev back.
- Show the running version: build `GIT_SHA` into the image, and pass `APP_VERSION`/`APP_ENV` at deploy time. Expose them at `/version` or in a footer.
- Cloud credentials come from OIDC, with one role per environment and the trust policy's `sub` condition set to `repo:<owner>/<repo>:environment:<env>`. Prod credentials are then only available to jobs that passed the prod gate.

## Step 7: verify, then hand over

1. Open a trivial PR (`docs: ...`). Check that `ci-ok` and `pr-title` run and that the merge is squash-only.
2. Merge a `fix:` PR. A release PR should appear with the next patch version and a CHANGELOG entry. **The release PR is opened by `GITHUB_TOKEN`, so CI doesn't run on it and `ci-ok` stays pending.** Close and reopen it, or configure a GitHub App: `RELEASE_APP_CLIENT_ID` variable plus `RELEASE_APP_PRIVATE_KEY` secret, which the user adds.
3. Merge the release PR. Check:
   - the tag, the GitHub Release and the CHANGELOG;
   - the version file was bumped;
   - publish or prod deploy waited for approval, then succeeded.
4. Only then delete the old branches (step 2.5), with the user's OK.
5. Add a short "How we work" section to the README:
   - branch from main, keep PRs under about 2 days;
   - Conventional Commit titles;
   - nothing merges red;
   - if main breaks, revert first and fix after;
   - release by merging the release PR;
   - pre-releases (see below).

## Pre-releases from main

```bash
git commit --allow-empty -m "chore: release 1.4.0-rc.1" -m "Release-As: 1.4.0-rc.1"
```

Push this through a PR as usual. The squash commit must keep the trailer: with `squash_merge_commit_message=PR_BODY`, put `Release-As: 1.4.0-rc.1` in the PR body. The release PR then proposes `1.4.0-rc.1`. The workflow marks tags containing `-` as GitHub pre-releases. PEP 440 normalises `1.4.0-rc.1` to `1.4.0rc1`, and pip skips it unless the user asks with `--pre`.

A branch is only justified for patching an old major version: cut `release/1.x` from the `v1.9.0` tag when it's needed and cherry-pick fixes onto it.

## Unfinished work without a dev branch

- **Libraries:** private (`_name`) or an `experimental` subpackage. Remove things through deprecation: warn in a minor release (`typing_extensions.deprecated`), remove in the next major.
- **Applications:** feature flags that are off by default, set per environment, each with an owner and a removal date. Lifecycle: add the flag (off), enable it, then remove it in a follow-up PR.
- Database or API changes go expand → migrate → contract, so the old and new versions can run side by side.

## Gotchas seen in practice

- **Release PRs don't trigger CI** (`GITHUB_TOKEN`). Neither do checks from a `workflow_dispatch` run: they aren't linked to the PR and don't satisfy the ruleset. Use close/reopen or an App token.
- **release-please only rewrites its PR when the title or body changes.** If a config change doesn't show up, close the PR and rerun the workflow.
- **Workflow-level `concurrency`** lets a job waiting on environment approval block the next release run. Put concurrency on the job instead.
- **`pull_request_target` is restricted on public repos.** Run actions/labeler on `pull_request`.
- **Ruff formats Python code blocks in `README.md`.** Run lint locally before pushing docs.
- **A brand-new GHCR package** can refuse the first manifest push. Re-running the job worked.
- **Self-hosted runners and public repos don't mix.** Anyone can fork a public repo and open a PR, and an approved run executes their code on your machine. Keep self-hosted runners on private repos. If a public repo must use one, run only GitHub-hosted runners on `pull_request`, and guard self-hosted jobs with `if: github.event_name != 'pull_request' || github.event.pull_request.head.repo.full_name == github.repository`. `setup-repo.sh` also makes every outside contributor's run wait for approval.
- **Template repositories don't copy rulesets or settings.** That's why the ruleset file and `setup-repo.sh` live in the repo. For many repos in an organization, prefer org-level rulesets targeted by a custom property, ideally managed with Terraform.

## Rules for you while migrating

- Never push to `main` directly once the ruleset exists. Every change goes through a PR.
- Ask before you delete branches, change the default branch, enable real publishing, or add environment reviewers.
- Never handle secrets: the user adds App keys and cloud role ARNs themselves.
- Run the repo's lint and tests locally before every push.
