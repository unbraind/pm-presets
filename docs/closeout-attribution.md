# Closeout attribution

Tag host implementation work `upstream` and add `upstream:unresolved` while
the host repair is outstanding. Package changelog and release-note commands
exclude items carrying either tag. The package checks the current tracker
before reconstructing Git tag snapshots, so an upstream marker added during
reopening also suppresses earlier package attribution for that item.
`npm run changelog` rebuilds tracker-generated sections and keeps the tagged
bytes of published release sections, including the original 2026.11.1 notes.
For historical corrections, `pmChangelog.publishedSectionOverrides` in
`package.json` accepts a tag string to select a complete published section.
Use `{ "restoreMissingEntriesFrom": "v2026.12.12" }` to recover missing bullets
while keeping the current published heading and entries. Presets uses this
form for 2026.5.28. Compare the resulting bullet order and heading against the
source and current npm artifacts, and check that no section lists the same item
twice: the published generator can add a second bullet for an item that a later
release published in escaped or reworded form (2026.8.31 and 2026.7.23 are not
restored for that reason, #311). Restoring pm-14it in 2026.6.3 awaits
[pm-changelog#562](https://github.com/unbraind/pm-changelog/issues/562).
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
does not announce a new release. CI and `release:check` use
`changelog:check:local` to accept either the prepared release or the canonical
history projection. Gated issue sync runs the read-only `changelog:check`.
It verifies published sections and accepts pending-only drift for an untagged
version. Daily Release and npm's prepublish lifecycle use the direct
`changelog:check:release` hook with `--check-pending` to require current
prepared notes before publication. The shared preparer needs to see the direct
generator call and rejects pending-release suppression in a versioned release
hook. The checks accept either LF or CRLF and preserve the file on disk.

The direct hooks forward `.agents/pm` to the pinned item reader. To read a
different tracker from this checkout, append `--pm-arg=--pm-path=<path>` to
a generator or notes hook. This keeps Node's reader script before the tracker
arguments in the child command.

Before removing `upstream:unresolved`, record the actual upstream repair revision
and SDK/CLI regression evidence meeting the follow-up's acceptance criteria.
Apply the common version coverage rule and the guard's required CLI witness
before recording its retirement. [Host SDK retirement checklist](../README.md#retiring-host-sdk-compatibility-guards)
For an inaccurate closeout, reopen through the pinned pm CLI and append a correction;
preserve every prior audit event. Reopening clears completion fields without
releasing someone else's claim.
