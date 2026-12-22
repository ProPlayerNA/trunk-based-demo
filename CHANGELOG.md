# Changelog

## [1.0.2](https://github.com/ProPlayerNA/trunk-based-demo/compare/v1.0.1...v1.0.2) (2026-12-22)


### Documentation

* add the gitflow-to-tbd Claude Code skill for migrating other repos ([#15](https://github.com/ProPlayerNA/trunk-based-demo/issues/15)) ([86555af](https://github.com/ProPlayerNA/trunk-based-demo/commit/86555afc965f2ae3a74c398691248ea6b3db84ea))
* use Renovate instead of Dependabot in the gitflow-to-tbd skill ([#19](https://github.com/ProPlayerNA/trunk-based-demo/issues/19)) ([b0ef4af](https://github.com/ProPlayerNA/trunk-based-demo/commit/b0ef4af535439204a483bac65281ee58d4cbfa80))


### CI / Security

* **deps:** Bump googleapis/release-please-action from 5.0.1 to 5.0.2 in the actions group ([#13](https://github.com/ProPlayerNA/trunk-based-demo/issues/13)) ([af8e830](https://github.com/ProPlayerNA/trunk-based-demo/commit/af8e83000d164cef82f5f1618dc579a8ff602808))
* keep CI green while the repo is private ([#16](https://github.com/ProPlayerNA/trunk-based-demo/issues/16)) ([9e25e9c](https://github.com/ProPlayerNA/trunk-based-demo/commit/9e25e9c07e781443c5aaefa12588d7050d7a474b))
* replace Dependabot with Renovate ([#20](https://github.com/ProPlayerNA/trunk-based-demo/issues/20)) ([12c31f3](https://github.com/ProPlayerNA/trunk-based-demo/commit/12c31f36f228cded0a48ae1c711d177d289e5236))
* require approval for every outside contributor's workflow run ([#17](https://github.com/ProPlayerNA/trunk-based-demo/issues/17)) ([7475d81](https://github.com/ProPlayerNA/trunk-based-demo/commit/7475d81ec62635bfa352ef5079fd7cd8417f97fa))

## [1.0.1](https://github.com/ProPlayerNA/trunk-based-demo/compare/v1.0.0...v1.0.1) (2026-12-09)


### Documentation

* explain feature flags and the broken-main runbook ([#11](https://github.com/ProPlayerNA/trunk-based-demo/issues/11)) ([2153fa2](https://github.com/ProPlayerNA/trunk-based-demo/commit/2153fa2ee01163189d47ba3ea5ea97d28725bbe6))

## 1.0.0 (2026-12-09)


### Features

* add personalized greeting behind flag ([#1](https://github.com/ProPlayerNA/trunk-based-demo/issues/1)) ([975d23d](https://github.com/ProPlayerNA/trunk-based-demo/commit/975d23da72eaddddabf461ebebc3f59dbf9edcf9))
* enable personalized greeting ([#2](https://github.com/ProPlayerNA/trunk-based-demo/issues/2)) ([0a9b3d6](https://github.com/ProPlayerNA/trunk-based-demo/commit/0a9b3d68c17d0052e463a6ba3f0f8965b626df48))


### Refactoring

* remove personalized_greeting flag ([#3](https://github.com/ProPlayerNA/trunk-based-demo/issues/3)) ([b048aa0](https://github.com/ProPlayerNA/trunk-based-demo/commit/b048aa0415f13666ffefe8e9212b5021b4f70cfc))


### Tests

* split unit and integration suites with a coverage gate ([#5](https://github.com/ProPlayerNA/trunk-based-demo/issues/5)) ([4d90655](https://github.com/ProPlayerNA/trunk-based-demo/commit/4d906557e90a0a21400b25d6b50c21e2d153dc8c))


### CI / Security

* add CodeQL, dependency review and Dependabot ([#7](https://github.com/ProPlayerNA/trunk-based-demo/issues/7)) ([7ab1013](https://github.com/ProPlayerNA/trunk-based-demo/commit/7ab1013d2b9ddf85955e2272b423fee09b91de35))
* automate versioning and releases with release-please ([#8](https://github.com/ProPlayerNA/trunk-based-demo/issues/8)) ([196d9e4](https://github.com/ProPlayerNA/trunk-based-demo/commit/196d9e445d07e849f3971af659ed20ad64e44412))
* label PRs by area and type ([#4](https://github.com/ProPlayerNA/trunk-based-demo/issues/4)) ([aa89961](https://github.com/ProPlayerNA/trunk-based-demo/commit/aa89961694fea41e4a98a4799c0164bcde0d95fa))
* open release PRs with a GitHub App token when configured ([#10](https://github.com/ProPlayerNA/trunk-based-demo/issues/10)) ([772c1b0](https://github.com/ProPlayerNA/trunk-based-demo/commit/772c1b06ef86b6b3c37f4a458499c804da98d9d3))
* run labeler on pull_request instead of pull_request_target ([#6](https://github.com/ProPlayerNA/trunk-based-demo/issues/6)) ([0c6792b](https://github.com/ProPlayerNA/trunk-based-demo/commit/0c6792b53876e0eab4b8ba0ea12891f06e28868b))
