# Changelog

## 2027.1.2 - 2027-01-02

### Fixed

- Require pm 2026.11.23, because with older versions a command started through the SDK can wait forever ([pm-minimum-pm](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-minimum-pm.toon))

## 2027.1.1 - 2027-01-01

### Fixed

- Give unknown preset IDs a runnable recovery command ([pm-29p4](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-29p4.toon))
- Make the pm-presets README runnable end to end ([pm-5mng](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-5mng.toon))
- The daily issue sync fails with the pinned pm-github ([pm-presets-sync-pin-2026-12-30](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-presets-sync-pin-2026-12-30.toon))

### Dependencies

- Bump jscpd ([#360](https://github.com/unbraind/pm-presets/pull/360))
- Bump unbraind/pm-ops/.github/workflows/daily-release.yml ([#361](https://github.com/unbraind/pm-presets/pull/361))

## 2026.12.31 - 2026-12-31

### Fixed

- The full property test expects the prefix rule from before \#353 ([pm-deep-prefix-model](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-deep-prefix-model.toon))
- Preserve tracker prefixes when applying presets ([pm-l0ct](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-l0ct.toon))

### Other

- Test that the simulation passes on unexpected errors ([pm-simulation-other-errors](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-simulation-other-errors.toon))

### Dependencies

- Bump the pm-toolchain group with 3 updates ([#357](https://github.com/unbraind/pm-presets/pull/357))

## 2026.12.30 - 2026-12-30

### Fixed

- Fail closed on exact all-source coverage, docstrings, lint, and duplication ([pm-915f](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-915f.toon))

### Dependencies

- Bump minimatch from 11.0.12 to 11.0.31 ([#352](https://github.com/unbraind/pm-presets/pull/352))
- Bump the pm-toolchain group with 3 updates ([#350](https://github.com/unbraind/pm-presets/pull/350))

## 2026.12.29 - 2026-12-29

### Added

- Use an exported setup in another workspace ([pm-apply-exported-preset](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/features/pm-apply-exported-preset.toon))

### Other

- Adopt the released reusable Daily Release caller ([pm-presets-release-caller-rollout](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-presets-release-caller-rollout.toon)) (recorded late, declared release v2026.11.15)
- Use the unbrained commit identity ([pm-presets-identity-unbrained](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-presets-identity-unbrained.toon)) (recorded late, declared release v2026.11.20)

### Dependencies

- Bump the pm-toolchain group with 3 updates ([#347](https://github.com/unbraind/pm-presets/pull/347))

## 2026.12.28 - 2026-12-28

### Other

- Describe the declarations that the docstring check did not see ([pm-docstrings-after-interfaces](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-docstrings-after-interfaces.toon))

## 2026.12.26 - 2026-12-26

### Dependencies

- Bump pm-changelog ([#342](https://github.com/unbraind/pm-presets/pull/342))

## 2026.12.25 - 2026-12-25

### Dependencies

- Bump the pm-github-workflows group with 2 updates ([#339](https://github.com/unbraind/pm-presets/pull/339))
- Bump the codeql-action group with 2 updates ([#338](https://github.com/unbraind/pm-presets/pull/338))
- Bump the pm-toolchain group with 2 updates ([#337](https://github.com/unbraind/pm-presets/pull/337))

## 2026.12.24 - 2026-12-24

### Fixed

- Authenticate CI release lookups and continue merged releases from their tag ([pm-presets-ci-token-continuation](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-presets-ci-token-continuation.toon))

### Dependencies

- Bump pm-changelog ([#335](https://github.com/unbraind/pm-presets/pull/335))
- Bump the dependencies group across 1 directory with 2 updates ([#330](https://github.com/unbraind/pm-presets/pull/330))

## 2026.12.23 - 2026-12-23

### Dependencies

- Bump the pm-toolchain group with 2 updates ([#332](https://github.com/unbraind/pm-presets/pull/332))
- Bump the codeql-action group with 2 updates ([#313](https://github.com/unbraind/pm-presets/pull/313))

## 2026.12.22 - 2026-12-22

### Dependencies

- Bump the pm-toolchain group with 2 updates ([#329](https://github.com/unbraind/pm-presets/pull/329))

## 2026.12.21 - 2026-12-21

No changes.

## 2026.12.20 - 2026-12-20

### Fixed

- Restore published item bullets dropped since 2026.12.13 ([pm-github-314514b3037c-303](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-303.toon))

## 2026.12.19 - 2026-12-19

### Closed

- Closed: Review existing linked-item pairs in the 2026.8.31 and 2026.7.23 changelog sections ([pm-github-314514b3037c-311](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-311.toon))

### Dependencies

- Bump @babel/eslint-parser ([#321](https://github.com/unbraind/pm-presets/pull/321))
- Bump the pm-toolchain group with 2 updates ([#320](https://github.com/unbraind/pm-presets/pull/320))

## 2026.12.18 - 2026-12-18

### Dependencies

- Bump pm-ops ([#316](https://github.com/unbraind/pm-presets/pull/316))
- Bump unbraind/pm-ops/.github/workflows/daily-release.yml ([#315](https://github.com/unbraind/pm-presets/pull/315))
- Bump the pm-github-workflows group with 2 updates ([#314](https://github.com/unbraind/pm-presets/pull/314))

## 2026.12.17 - 2026-12-17

### Dependencies

- Bump pm-ops ([#307](https://github.com/unbraind/pm-presets/pull/307))

## 2026.12.16 - 2026-12-16

### Dependencies

- Bump eslint ([#301](https://github.com/unbraind/pm-presets/pull/301))

## 2026.12.15 - 2026-12-15

### Fixed

- Give the synthetic closeout fixture its own manifest configuration ([pm-presets-closeout-fixture-overrides-1214](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-presets-closeout-fixture-overrides-1214.toon))

### Other

- Restore published changelog corrections ([pm-presets-restore-published-sections-1214](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-presets-restore-published-sections-1214.toon))

### Closed

- Closed: Toolchain bump reintroduces upstream-only fixes into tagged closeout notes ([pm-github-314514b3037c-274](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-274.toon))

### Dependencies

- Bump the dependencies group with 2 updates ([#298](https://github.com/unbraind/pm-presets/pull/298))

## 2026.12.14 - 2026-12-14

No changes.

## 2026.12.13 - 2026-12-13

### Fixed

- Toolchain 2026.12.12 (pm-changelog published-section immutability) fails two closeout tests ([pm-github-314514b3037c-288](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-288.toon))
- Daily gated issue sync is failing ([pm-github-314514b3037c-252](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-252.toon))

### Closed

- Closed: Migrate to pm-ops/release-changelog-date: the exported verifier refuses the inline node --eval generator wrapper ([pm-github-314514b3037c-276](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-276.toon))
- Closed: Verify host create template option fidelity at runtime handoff ([pm-github-314514b3037c-259](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-259.toon))
- Closed: Release timeout reports stale approval state after successful automatic approvals ([pm-github-314514b3037c-198](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-198.toon))
- Closed: Node 22 main coverage gate fails at 99.95% despite 344 passing tests ([pm-github-314514b3037c-194](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-194.toon))
- Closed: Closeout marks unresolved upstream template SDK defect as fixed by adapter mitigation ([pm-github-314514b3037c-184](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-184.toon))
- Closed: Secret parameter redaction misses JSON-escaped values in dry-run settings output ([pm-github-314514b3037c-173](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-173.toon))
- Closed: Parameter defaults validate trimmed values but resolve raw whitespace ([pm-github-314514b3037c-171](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-171.toon))

## 2026.12.12 - 2026-12-12

### Fixed

- Adopt the canonical fleet ESLint and duplication gates ([pm-g4zr](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-g4zr.toon))

## 2026.12.11 - 2026-12-11

### Other

- Use pm-ops' shared changelog date verifier export ([pm-presets-shared-changelog-date](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-presets-shared-changelog-date.toon))

## 2026.12.10 - 2026-12-10

### Fixed

- Release hooks call pm-changelog directly (\#276) ([pm-vd12](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-vd12.toon))

### Dependencies

- Bump actions/setup-node from 7.1.0 to 7.2.0 ([#278](https://github.com/unbraind/pm-presets/pull/278))
- Bump unbraind/pm-ops/.github/workflows/daily-release.yml ([#279](https://github.com/unbraind/pm-presets/pull/279))
- Bump the pm-github-workflows group with 2 updates ([#277](https://github.com/unbraind/pm-presets/pull/277))

## 2026.12.9 - 2026-12-09

No changes.

## 2026.12.8 - 2026-12-08

### Dependencies

- Bump the codeql-action group across 1 directory with 2 updates ([#244](https://github.com/unbraind/pm-presets/pull/244))

## 2026.12.4 - 2026-12-04

### Dependencies

- Bump unbraind/pm-ops/.github/workflows/daily-release.yml ([#265](https://github.com/unbraind/pm-presets/pull/265))
- Bump @unbrained/pm-cli ([#266](https://github.com/unbraind/pm-presets/pull/266))
- Bump the pm-github-workflows group with 2 updates ([#264](https://github.com/unbraind/pm-presets/pull/264))

## 2026.12.3 - 2026-12-03

### Dependencies

- Bump the pm-toolchain group with 3 updates ([#262](https://github.com/unbraind/pm-presets/pull/262))

## 2026.11.30 - 2026-11-30

### Dependencies

- Bump @types/node from 26.6.6 to 26.6.11 in the dependencies group ([#257](https://github.com/unbraind/pm-presets/pull/257))

## 2026.11.26 - 2026-11-26

### Dependencies

- Bump @unbrained/pm-cli from 2026.11.23 to 2026.11.24 in the pm-toolchain group ([#250](https://github.com/unbraind/pm-presets/pull/250))
- Bump unbraind/pm-ops/.github/workflows/daily-release.yml from 2026.11.14 to 2026.11.22 ([#245](https://github.com/unbraind/pm-presets/pull/245))

## 2026.11.23 - 2026-11-23

No changes.

## 2026.11.20 - 2026-11-20

No changes.

## 2026.11.18 - 2026-11-18

### Dependencies

- Bump @unbrained/pm-cli from 2026.11.13 to 2026.11.14 in the pm-toolchain group ([#231](https://github.com/unbraind/pm-presets/pull/231))

## 2026.11.15 - 2026-11-15

### Dependencies

- Bump the pm-toolchain group with 2 updates ([#228](https://github.com/unbraind/pm-presets/pull/228))

## 2026.11.14 - 2026-11-14

### Dependencies

- Bump unbraind/pm-github/.github/workflows/pm-github-closeout.yml ([#215](https://github.com/unbraind/pm-presets/pull/215))
- Bump unbraind/pm-github/.github/workflows/pm-github-sync.yml ([#214](https://github.com/unbraind/pm-presets/pull/214))
- Bump the codeql-action group with 2 updates ([#213](https://github.com/unbraind/pm-presets/pull/213))
- Bump the pm-toolchain group with 2 updates ([#217](https://github.com/unbraind/pm-presets/pull/217))

## 2026.11.13 - 2026-11-13

### Dependencies

- Bump @unbrained/pm-cli ([#212](https://github.com/unbraind/pm-presets/pull/212))
- Bump @unbrained/pm-cli ([#210](https://github.com/unbraind/pm-presets/pull/210))

## 2026.11.11 - 2026-11-11

### Dependencies

- Bump the pm-toolchain group across 1 directory with 2 updates ([#208](https://github.com/unbraind/pm-presets/pull/208))

## 2026.11.10 - 2026-11-10

### Fixed

- Make diff coverage deterministic across supported Node runtimes ([pm-b86q](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-b86q.toon))
- Certify saved typed-binding snapshot hardening against current main ([pm-xm9t](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-xm9t.toon))

### Closed

- Closed: Node 22 main coverage gate fails at 99.95% despite 344 passing tests ([pm-github-314514b3037c-194](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-194.toon))

### Dependencies

- Bump the pm-toolchain group across 1 directory with 3 updates ([#206](https://github.com/unbraind/pm-presets/pull/206))
- Bump unbraind/pm-github/.github/workflows/pm-github-sync.yml ([#202](https://github.com/unbraind/pm-presets/pull/202))
- Bump unbraind/pm-github/.github/workflows/pm-github-closeout.yml ([#201](https://github.com/unbraind/pm-presets/pull/201))
- Bump @unbrained/pm-cli ([#200](https://github.com/unbraind/pm-presets/pull/200))

## 2026.11.5 - 2026-11-05

### Fixed

- Ignore managed extension files so the scheduled issue sync can commit ([pm-11xf](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-11xf.toon))

### Security

- Salvage sensitive legacy setting refusals and snapshot capture from the unmerged typed-binding review ([pm-yaji](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-yaji.toon))

### Dependencies

- Bump @unbrained/pm-cli ([#197](https://github.com/unbraind/pm-presets/pull/197))
- Bump the pm-toolchain group with 3 updates ([#193](https://github.com/unbraind/pm-presets/pull/193))
- Bump @types/node ([#190](https://github.com/unbraind/pm-presets/pull/190))
- Bump the pm-toolchain group with 2 updates ([#189](https://github.com/unbraind/pm-presets/pull/189))

## 2026.11.1 - 2026-11-01

### Added

- Typed parameter binding manifests: declare preset parameters once, resolve across settings, templates and seeds ([pm-qz1k](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/features/pm-qz1k.toon))

### Fixed

- Upstream template SDK loses own keys and inherits phantom builtin names ([pm-7km8](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-7km8.toon))

## 2026.10.30 - 2026-10-30

### Fixed

- Resolve the host SDK through symlinked pm entry points ([pm-jzy6](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-jzy6.toon))

### Closed

- Closed: Secret parameter redaction misses JSON-escaped values in dry-run settings output ([pm-github-314514b3037c-173](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-173.toon))
- Closed: Parameter defaults validate trimmed values but resolve raw whitespace ([pm-github-314514b3037c-171](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-171.toon))

### Dependencies

- Bump the pm-toolchain group across 1 directory with 3 updates ([#179](https://github.com/unbraind/pm-presets/pull/179))
- Bump unbraind/pm-github/.github/workflows/pm-github-closeout.yml ([#178](https://github.com/unbraind/pm-presets/pull/178))
- Bump the codeql-action group across 1 directory with 2 updates ([#176](https://github.com/unbraind/pm-presets/pull/176))
- Bump unbraind/pm-github/.github/workflows/pm-github-sync.yml ([#177](https://github.com/unbraind/pm-presets/pull/177))

## 2026.10.29 - 2026-10-29

### Dependencies

- Bump the pm-toolchain group across 1 directory with 3 updates ([#172](https://github.com/unbraind/pm-presets/pull/172))

## 2026.10.28 - 2026-10-28

### Other

- Stop Hound from linting generated dist/ output ([pm-hound-generated-dist](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-hound-generated-dist.toon))

### Dependencies

- Bump the pm-toolchain group with 3 updates ([#166](https://github.com/unbraind/pm-presets/pull/166))

## 2026.10.27 - 2026-10-27

### Changed

- Use the pm SDK for preset seed creation ([pm-1j8u](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-1j8u.toon))

## 2026.10.26 - 2026-10-26

### Added

- Preview preset stacks through host profile composition ([pm-1eww](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/features/pm-1eww.toon))

### Other

- Point the npm homepage at the package catalog and link the author ([pm-39f2](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-39f2.toon))

### Closed

- Closed: Point the npm homepage at the package's website and link the author ([pm-github-314514b3037c-161](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-github-314514b3037c-161.toon))

## 2026.10.25 - 2026-10-25

### Added

- Negotiate preset prerequisites before settings changes ([pm-8dq2](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/features/pm-8dq2.toon))
- Preserve local settings through versioned preset upgrades ([pm-qgje](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/features/pm-qgje.toon))
- Simulate preset agent workflows before workspace installation ([pm-ygsu](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/features/pm-ygsu.toon))

### Fixed

- Preserve SDK refusal identity when loading create templates ([pm-bzvf](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-bzvf.toon))
- Clarify reconciliation evidence limits in merge-safety documentation ([pm-jau2](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-jau2.toon))

## 2026.10.24 - 2026-10-24

### Dependencies

- Bump the pm-toolchain group across 1 directory with 3 updates ([#146](https://github.com/unbraind/pm-presets/pull/146))

## 2026.10.23 - 2026-10-23

### Changed

- Enable the gated GitHub issue sync ([pm-1631](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-1631.toon))
- Adopt pm-github 2026.10.16: default-branch-safe gated sync and daily gated closeout PRs ([pm-1ugy](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-1ugy.toon))

### Fixed

- Propagate the docstring gate entry guard fix ([pm-wqll](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-wqll.toon))
- The publish-attestation gate misses a publish routed through an unquoted shell variable ([pm-mzg9](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-mzg9.toon))
- Preset apply bypasses workspace settings history and leaves strict health failing ([pm-1vx6](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-1vx6.toon))
- Keep weekly toolchain bumps compatible with audited preset replacement and prepare behavior ([pm-0czt](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-0czt.toon))
- The release job authenticated with a stored npm token that expired, so publishing stopped while every other gate stayed green ([pm-6e1a](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-6e1a.toon))
- A release run bumped and committed a new version every night while publishing was impossible, because the only externally-failable step runs last ([pm-nhcz](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-nhcz.toon))

### Other

- Certify pm-presets on PM CLI SDK 2026.9.28 and current published release helpers ([pm-weky](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-weky.toon))

### Closed

- Closed: Fix release publish ordering before protected main push ([pm-g33z](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-g33z.toon))

### Dependencies

- Bump the codeql-action group across 1 directory with 2 updates ([#149](https://github.com/unbraind/pm-presets/pull/149))
- Bump unbraind/pm-github/.github/workflows/pm-github-sync.yml ([#152](https://github.com/unbraind/pm-presets/pull/152))
- Bump unbraind/pm-github/.github/workflows/pm-github-closeout.yml ([#150](https://github.com/unbraind/pm-presets/pull/150))
- Bump actions/setup-node from 7.0.0 to 7.1.0 ([#151](https://github.com/unbraind/pm-presets/pull/151))

## 2026.10.21 - 2026-10-21

### Dependencies

- Bump the pm-toolchain group with 2 updates ([#144](https://github.com/unbraind/pm-presets/pull/144))

## 2026.10.20 - 2026-10-20

### Dependencies

- Bump the pm-toolchain group with 3 updates ([#142](https://github.com/unbraind/pm-presets/pull/142))

## 2026.10.17 - 2026-10-17

### Dependencies

- Bump the pm-toolchain group with 3 updates ([#140](https://github.com/unbraind/pm-presets/pull/140))

## 2026.10.16 - 2026-10-16

### Dependencies

- Bump the codeql-action group with 2 updates ([#137](https://github.com/unbraind/pm-presets/pull/137))
- Bump the pm-toolchain group with 3 updates ([#136](https://github.com/unbraind/pm-presets/pull/136))

## 2026.10.15 - 2026-10-15

### Dependencies

- Bump @unbrained/pm-cli ([#134](https://github.com/unbraind/pm-presets/pull/134))

## 2026.10.14 - 2026-10-14

### Dependencies

- Bump @unbrained/pm-cli ([#130](https://github.com/unbraind/pm-presets/pull/130))
- Bump @types/node ([#131](https://github.com/unbraind/pm-presets/pull/131))

## 2026.10.12 - 2026-10-12

### Fixed

- Keep weekly toolchain bumps compatible with audited preset replacement and prepare behavior ([pm-0czt](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-0czt.toon))

### Dependencies

- Bump the pm-toolchain group across 1 directory with 3 updates ([#126](https://github.com/unbraind/pm-presets/pull/126))

## 2026.10.7 - 2026-10-07

### Dependencies

- Bump @unbrained/pm-cli ([#124](https://github.com/unbraind/pm-presets/pull/124))

## 2026.10.6 - 2026-10-06

### Dependencies

- Bump @types/node ([#122](https://github.com/unbraind/pm-presets/pull/122))

## 2026.10.5 - 2026-10-05

### Other

- Auto-merge green Dependabot updates and group the pm toolchain into one daily PR ([pm-v1it](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-v1it.toon))

### Dependencies

- Bump the codeql-action group across 1 directory with 2 updates ([#115](https://github.com/unbraind/pm-presets/pull/115))
- Bump the dependencies group with 2 updates ([#119](https://github.com/unbraind/pm-presets/pull/119))
- Bump @unbrained/pm-cli from 2026.9.30 to 2026.10.1 ([#111](https://github.com/unbraind/pm-presets/pull/111))

## 2026.10.4 - 2026-10-04

No changes.

## 2026.9.26 - 2026-09-26

### Other

- Certify pm CLI 2026.9.23 and adopt the guarded pm-ops merge-driver launcher ([pm-deqt](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-deqt.toon))

## 2026.9.25 - 2026-09-25

### Dependencies

- Bump @types/node from 26.5.1 to 26.6.2 ([#104](https://github.com/unbraind/pm-presets/pull/104))
- Bump the codeql-action group with 2 updates ([#105](https://github.com/unbraind/pm-presets/pull/105))

## 2026.9.22 - 2026-09-22

### Fixed

- A publish that npm accepts late is reported as failed and the GitHub Release is skipped on bun mirror lag ([pm-y8lz](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-y8lz.toon))

### Other

- Certify pm CLI 2026.9.21 and install merge drivers through the canonical pm-ops launcher ([pm-wmxk](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-wmxk.toon))

## 2026.9.18 - 2026-09-18

### Other

- Certify pm CLI 2026.9.17 ([pm-yffv](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-yffv.toon))

### Dependencies

- Bump pm-changelog from 2026.9.6 to 2026.9.13 ([#95](https://github.com/unbraind/pm-presets/pull/95))
- Bump @types/node from 26.5.0 to 26.5.1 ([#96](https://github.com/unbraind/pm-presets/pull/96))
- Bump @unbrained/pm-cli from 2026.9.12 to 2026.9.14 ([#97](https://github.com/unbraind/pm-presets/pull/97))
- Bump pm-ops from 2026.9.11 to 2026.9.13 ([#98](https://github.com/unbraind/pm-presets/pull/98))
- Bump the codeql-action group with 2 updates ([#99](https://github.com/unbraind/pm-presets/pull/99))

## 2026.9.13 - 2026-09-13

### Other

- Certify pm CLI 2026.9.12 and the pm-ops 2026.9.11 auditor ([pm-cmnc](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-cmnc.toon))

## 2026.9.11 - 2026-09-11

### Other

- Certify pm CLI 2026.9.10 and pick up the canonical auditor fixes the lockfile was holding back ([pm-1kos](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-1kos.toon))

### Dependencies

- Bump @types/node from 26.4.0 to 26.5.0 ([#89](https://github.com/unbraind/pm-presets/pull/89))

## 2026.9.9 - 2026-09-09

### Other

- Close the coverage mandate gap ([pm-kqnt](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-kqnt.toon))

## 2026.9.8 - 2026-09-08

### Security

- Consume the canonical attestation gate instead of carrying a copy of it ([pm-y0j0](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-y0j0.toon))

### Dependencies

- Bump @unbrained/pm-cli from 2026.8.27 to 2026.8.31 ([#80](https://github.com/unbraind/pm-presets/pull/80))

## 2026.9.4 - 2026-09-04

### Dependencies

- Bump pm-ops from 2026.8.17 to 2026.8.31 ([#82](https://github.com/unbraind/pm-presets/pull/82))
- Bump pm-changelog from 2026.8.22 to 2026.8.31 ([#81](https://github.com/unbraind/pm-presets/pull/81))

## 2026.9.1 - 2026-09-01

### Fixed

- This repository has never produced a static analysis, because it runs no CodeQL workflow ([pm-q9vo](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-q9vo.toon))
- Group codeql-action bumps into one pull request to end the split-PR deadlock ([pm-jg3f](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-jg3f.toon))

### Dependencies

- Bump @types/node from 26.2.0 to 26.4.0 ([#77](https://github.com/unbraind/pm-presets/pull/77))
- Bump @unbrained/pm-cli from 2026.8.24 to 2026.8.27 ([#78](https://github.com/unbraind/pm-presets/pull/78))

## 2026.8.31 - 2026-08-31

### Fixed

- The release changelog remained Unreleased after the release tag was created ([pm-70um](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-70um.toon))

## 2026.8.29 - 2026-08-29

### Fixed

- Finish suffix-safe changelog date verification ([pm-75jv](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-75jv.toon))
- Harden publish attestation scanner against review bypasses ([pm-scbd](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-scbd.toon))
- A failed provenance publish silently falls back to an unattested one ([pm-acsd](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-acsd.toon))
- Stabilise the changelog gate release date by deriving it from the calendar version instead of the clock ([pm-rwp3](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-rwp3.toon))

## 2026.8.28 - 2026-08-28

### Fixed

- changelog scripts read the pm workspace with default budgets instead of canonical complete reads ([pm-4wc5](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-4wc5.toon))

### Other

- Relocate the preset catalog out of manifest.json and guard the closed manifest vocabulary ([pm-3e1u](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-3e1u.toon))

### Closed

- Closed: The identity gate deadlocks the one remediation its own failure message prescribes ([pm-dc4q](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-dc4q.toon))

### Dependencies

- Bump @unbrained/pm-cli from 2026.8.22 to 2026.8.24
- Bump pm-changelog from 2026.8.7 to 2026.8.17 ([#59](https://github.com/unbraind/pm-presets/pull/59))
- Bump @unbrained/pm-cli from 2026.8.15 to 2026.8.17 ([#58](https://github.com/unbraind/pm-presets/pull/58))
- Bump pm-ops from 2026.8.10 to 2026.8.17 ([#57](https://github.com/unbraind/pm-presets/pull/57))

## 2026.8.17 - 2026-08-17

### Fixed

- The manifest declared a pm CLI floor of 2026.7.28 while peerDependencies required 2026.8.7, so the CLI enforced a weaker minimum than npm ([pm-6n63](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-6n63.toon))

## 2026.8.14 - 2026-08-14

### Fixed

- A Dependabot bump to pm-cli 2026.8.10 turned the tracker's own history into a CI failure ([pm-q6jk](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-q6jk.toon))

### Dependencies

- Bump pm-ops from 2026.8.8 to 2026.8.10 ([#52](https://github.com/unbraind/pm-presets/pull/52))

## 2026.8.10 - 2026-08-10

### Other

- Adopt the mandatory docstring gate ([pm-l7yq](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-l7yq.toon))

## 2026.8.8 - 2026-08-08

### Other

- Align pm-presets with pm 2026.8.7 and harden merge-driver lifecycle ([pm-xtq2](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-xtq2.toon))

## 2026.8.7 - 2026-08-07

### Fixed

- Gate durable PM project health in CI on pm CLI 2026.8.6 ([pm-ruq3](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-ruq3.toon))

### Other

- Clear author-attribution health warning for \_workspace history events ([pm-un5v](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-un5v.toon))

## 2026.8.4 - 2026-08-04

### Other

- Resolve pm-changelog to the release that derives release dates in UTC ([pm-z2ip](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-z2ip.toon))

## 2026.8.1 - 2026-08-01

### Fixed

- Release commits discard the rebuilt dist, so the git-install path serves the previous version ([pm-hcjp](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-hcjp.toon))

## 2026.7.31 - 2026-07-31

### Dependencies

- Bump pm-changelog from 2026.7.26 to 2026.7.29 ([#38](https://github.com/unbraind/pm-presets/pull/38))
- Bump @types/node from 26.1.1 to 26.1.2 ([#39](https://github.com/unbraind/pm-presets/pull/39))
- Bump @unbrained/pm-cli from 2026.7.29 to 2026.7.30 ([#40](https://github.com/unbraind/pm-presets/pull/40))

## 2026.7.29 - 2026-07-29

### Added

- Run the test suite against TypeScript sources behind an uncheatable coverage gate ([pm-h67l](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/features/pm-h67l.toon))

### Other

- Adopt pm-cli 2026.7.29 ([pm-117o](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-117o.toon))

## 2026.7.28 - 2026-07-28

### Other

- Adopt pm-cli 2026.7.28 and migrate activation tests to the real SDK harness ([pm-tfz5](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-tfz5.toon))

## 2026.7.27 - 2026-07-27

### Fixed

- presets commands redeclared host-owned --json global, failing registration on pm-cli 2026.7.27 ([pm-i03k](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-i03k.toon))

### Other

- Type the flag tables and preset dispatch against real SDK contracts ([pm-y7s6](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-y7s6.toon))
- Adopt pm-cli 2026.7.26 typed authoring contracts and move registry tests onto the real activation harness ([pm-ggei](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-ggei.toon))

## 2026.7.26 - 2026-07-26

### Other

- Adopt --respect-item-release in changelog scripts and bump pm-changelog to 2026.7.24 ([pm-yg8d](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-yg8d.toon))
- Enable governance duplicate-detection advisory mode and adopt pm-cli 2026.7.25 ([pm-ra66](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-ra66.toon))

## 2026.7.25 - 2026-07-25

No changes.

## 2026.7.24 - 2026-07-24

### Dependencies

- Bump pm-changelog from 2026.7.15 to 2026.7.23 ([#26](https://github.com/unbraind/pm-presets/pull/26))
- Bump @unbrained/pm-cli from 2026.7.22 to 2026.7.23 ([#27](https://github.com/unbraind/pm-presets/pull/27))

## 2026.7.23 - 2026-07-23

### Fixed

- Recommend pm merge reconcile (2026.7.22) over raw history-repair in Multi-agent merge safety docs ([pm-jau2](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-jau2.toon))

### Other

- Adopt pm field-aware merge driver for multi-agent branch-merge safety ([pm-8mdk](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-8mdk.toon))

## 2026.7.22 - 2026-07-22

No changes.

## 2026.7.19 - 2026-07-19

### Other

- Readiness/package-governance audit 2026-05-29 ([pm-e1a3](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-e1a3.toon))
- Finish PR \#15: agent-workflow preset + unified presets flags (merge-conflict resolve, bot-review fixes, functional verify) ([pm-mnug](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-mnug.toon))
- Harden release bun-verify so registry-mirror lag cannot block the GitHub release ([pm-0f48](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-0f48.toon))

## 2026.7.17 - 2026-07-17

### Dependencies

- Bump pm-changelog from 2026.7.10 to 2026.7.15 ([#21](https://github.com/unbraind/pm-presets/pull/21))
- Bump @unbrained/pm-cli from 2026.7.10 to 2026.7.16 ([#20](https://github.com/unbraind/pm-presets/pull/20))
- Bump actions/setup-node from 6 to 7 ([#19](https://github.com/unbraind/pm-presets/pull/19))

## 2026.7.11 - 2026-07-11

### Dependencies

- Bump @types/node from 26.1.0 to 26.1.1 ([#17](https://github.com/unbraind/pm-presets/pull/17))
- Bump typescript from 6.0.3 to 7.0.2 ([#18](https://github.com/unbraind/pm-presets/pull/18))

## 2026.7.10-1 - 2026-07-10

### Other

- Production hardening and consolidated-preset governance pass 2026-07-09 ([pm-0y8x](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-0y8x.toon))
- SDK 2026.7.10 alignment and production readiness pass ([pm-fw94](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-fw94.toon))

## 2026.7.10 - 2026-07-10

No changes.

## 2026.7.7 - 2026-07-07

No changes.

## 2026.7.6 - 2026-07-06

### Fixed

- Fix release CI ordering (publish-before-tag) ([pm-kx7u](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-kx7u.toon))

### Other

- Align Node engine with pm CLI runtime ([pm-wf6l](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-wf6l.toon))
- Regenerate CHANGELOG after pm close item ([pm-65i9](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-65i9.toon))

## 2026.6.14 - 2026-06-14

No changes.

## 2026.6.13 - 2026-06-13

### Other

- Full-cycle hardening wave: pm-presets ([pm-mpyn](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-mpyn.toon))
- Daily Release publish step runs prepublishOnly post-tag: align npm publish with --ignore-scripts ([pm-is8q](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-is8q.toon))

## 2026.6.10 - 2026-06-10

No changes.

## 2026.6.9 - 2026-06-09

No changes.

## 2026.6.8 - 2026-06-08

No changes.

## 2026.6.7 - 2026-06-07

### Added

- Synchronize preset registry metadata with bundled kanban preset ([pm-rehf](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/features/pm-rehf.toon))

### Other

- Harden release readiness checks ([pm-7rjp](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-7rjp.toon))
- Align package dependencies to pm CLI/SDK 2026.6.6 ([pm-oaud](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/chores/pm-oaud.toon))

## 2026.6.4 - 2026-06-04

### Added

- Add presets apply --replace, diff --strict, and presets export ([pm-ehaf](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/features/pm-ehaf.toon))

## 2026.6.3-1 - 2026-06-03

### Added

- Deepen presets toolset: add show, diff, validate, enrich list ([pm-ruih](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/features/pm-ruih.toon))

### Other

- Unit tests + functional test against real workspace + release 2026.6.3 ([pm-q60r](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-q60r.toon))

## 2026.6.3 - 2026-06-02

### Added

- Add unified presets list/apply + kanban preset + registerItemTypes ([pm-14it](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/features/pm-14it.toon))
- Enrich presets list output + add --json; document apply idempotency ([pm-g9oh](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-g9oh.toon))

### Other

- DECISION: apply idempotency, --with-seeds, and capability array ([pm-cj9x](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-cj9x.toon))
- Implement presets validate \(all bundled presets parse/load\) ([pm-e2qb](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-e2qb.toon))
- Implement presets diff <name\> \(workspace vs preset, --json\) ([pm-xa8m](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-xa8m.toon))
- Implement presets show <name\> \(full definition, --json, exit 3\) ([pm-0r28](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-0r28.toon))

## 2026.6.2 - 2026-06-02

No changes.

## 2026.6.1 - 2026-06-01

### Fixed

- Preset handlers threw plain Error \(no exitCode\) → runtime double-invocation ([pm-xp9p](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-xp9p.toon))

## 2026.5.31 - 2026-05-31

No changes.

## 2026.5.30 - 2026-05-30

No changes.

## 2026.5.29-1 - 2026-05-29

No changes.

## 2026.5.29 - 2026-05-28

No changes.

## 2026.5.28

Initial release. Consolidates the 5 individual `pm-preset-*` packages into a
single `pm-presets` package:

- **bug-triage** (`pm triage-setup`) — strict governance for production incidents, hotfixes, and root-cause tracking
- **indie-dev** (`pm indie-setup`) — minimal-ceremony workspace for solo developers
- **open-source** (`pm oss-setup`) — issue triage and contributor-friendly templates for OSS maintainers
- **software-sprint** (`pm sprint-setup`) — sprint-based team workflow with epics, features, tasks, and bugs
- **startup-roadmap** (`pm roadmap-setup`) — investor-grade milestones and quarterly planning for startups

### Other

- Initial release: consolidate 5 pm-preset-\* packages into pm-presets ([pm-h9u0](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/tasks/pm-h9u0.toon))

