# Closeout attribution

Tag host implementation work `upstream` and add `upstream:unresolved` while
the host repair is outstanding. Package changelog and release-note commands
exclude items carrying either tag. The package checks the current tracker
before reconstructing Git tag snapshots, so an upstream marker added during
reopening also suppresses earlier package attribution for that item.
`npm run changelog` rebuilds the entire generated file to remove stale entries
from older sections.
Record a delivered adapter mitigation on its package-owned item.

PR #170 delivered the adapter changes with the typed parameter feature. That
feature appears under **Added** in the 2026.11.1 changelog. The template SDK
repair remains open on its own item. [Adapter delivery](https://github.com/unbraind/pm-presets/pull/170) · [Package item](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/features/pm-qz1k.toon) · [Host follow-up](https://github.com/unbraind/pm-presets/issues/253)

`npm run verify:closeout-attribution` reads the complete tracker through the SDK
and rejects a done-role status for `upstream:unresolved`. The automated closeout
caller runs this check before generating its changelog, and the full release
gate repeats it.
A merge that references or mitigates a host defect does not establish its repair.

Closeout generation passes `--no-pending-release`: an untagged package version
does not announce a new release. CI checks exact native generator output in
either historical-only or prepared-release mode, so both closeout PRs and release
metadata PRs can validate their intended artifacts. Checks never rewrite the file.
Publication also runs `changelog:check:release`, which requires the strict
prepared-release projection; historical-only notes cannot satisfy that check.
The release workflow's direct generation and check keep their release semantics.

Before removing `upstream:unresolved`, record the actual upstream repair revision
and SDK/CLI regression evidence meeting the follow-up's acceptance criteria.
Apply the common version coverage rule and the guard's required CLI witness
before recording its retirement. [Host SDK retirement checklist](../README.md#retiring-host-sdk-compatibility-guards)
For an inaccurate closeout, reopen through the pinned pm CLI and append a correction;
preserve every prior audit event. Reopening clears completion fields without
releasing someone else's claim.
