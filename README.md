# pm-presets

pm-presets configures [pm](https://github.com/unbraind/pm-cli) trackers with settings
and item templates for teams and solo developers.

## Quick start

With pm installed, open a new terminal in a folder outside any pm project or Git
repository and use it for every block below.

```bash
unset PM_PATH PM_AUTHOR
mkdir pm-presets-demo && cd pm-presets-demo &&
  pm init demo --author agent-a --defaults --agent-guidance skip &&
  pm package install npm:pm-presets --project
```

This setup creates the demo project. To repeat the guide, delete
`pm-presets-demo`, open a new terminal and start again.

Apply the sprint preset and create a task from its template.

```bash
pm presets apply software-sprint
pm create --template task --title "Run the sprint acceptance checks" --json
```

Copy the value of `id` from the `pm create` output. Use it in place of
`<id>` in `pm show <id>` to inspect the task.

## Available presets

| Preset | Setup command | Governance | Use |
|---|---|---|---|
| `bug-triage` | `pm triage-setup` | `custom`, strict close | Incident response |
| `indie-dev` | `pm indie-setup` | `minimal` | Solo development |
| `open-source` | `pm oss-setup` | `default` | Projects with community contributors |
| `software-sprint` | `pm sprint-setup` | `default` | Engineering teams running sprints |
| `startup-roadmap` | `pm roadmap-setup` | `custom`, strict metadata | Roadmap planning |
| `kanban` | `pm kanban-setup` | `minimal` | Continuous flow with `Card` items |
| `agent-workflow` | `pm agent-setup` | `default` | Agent work with `AgentRun` items |

## Usage

Use the setup command from the table or run `pm presets apply <id>`.

All setup commands share the same flags:

| Flag | Short | Description |
|---|---|---|
| `--force` | `-f` | Reconcile changed settings, templates and seeds with recorded preset ownership |
| `--dry-run` | `-n` | Preview artifacts; the host audit may create a lock file |
| `--prefix` | `-p` | Set a different workspace prefix explicitly |
| `--keep-settings` | | Keep conflicting workspace settings and apply the remaining changes |
| `--use-preset-settings` | | Use preset values for conflicting workspace settings |
| `--param <name>=<value>` | | Supply a declared preset parameter (repeatable; see [Preset parameters](#preset-parameters)) |
| `--params-file <file>` | | Read parameter values from a JSON object file |

Each setup command installs valid `pm create` templates and registers the
`templates show` runtime handler required by the current pm CLI, so
`pm create --template <name>` works after installing and applying this package.

## Managing presets

Beyond the per-preset `*-setup` aliases, pm-presets ships a unified, read-only
management surface plus a generic `apply`:

| Command | Description |
|---|---|
| `pm presets list` | Enumerate every bundled preset and what it configures (governance, built-in + custom item types, templates). |
| `pm presets show <id>` | Print the full definition of one preset: the settings patch it merges, every template (with its `pm create` option keys), and any custom item types it registers. |
| `pm presets diff <id>` | Compare the current workspace (`settings.json` + installed templates) against a preset and report what `apply` would add / change, including missing or changed complete templates and managed seed contents. Add `--strict` to exit non-zero on drift (CI/compliance). |
| `pm presets plan <id>` | Negotiate operational prerequisites before mutation; use `--composition` and `--target` for composed/provider plans. Missing required contracts exit 2. |
| `pm presets stack --input stack.json` | Preview a canonical preset stack; conflicting settings, templates and seed identities require explicit owner choices. |
| `pm presets validate` | Validate that all bundled presets parse and load coherently (governance enums, template names/options, registry↔export agreement). |
| `pm presets apply <id>` | Scaffold a preset into the current workspace (the generic form of the `*-setup` commands). Add `--replace` for a clean reset of the owned settings trees, or use `--file` for a setup of your own. |
| `pm presets export <name>` | Snapshot the **current** workspace's settings + templates as a reusable preset definition (JSON), to stdout or a file. `apply --file` and `diff --file` read it. |

All of the read-only commands accept `--json` for machine-readable output, and
all commands accept `--help`. If a preset ID is unknown, the command exits
with code 3. Run `pm presets list` to find valid IDs.

The strict comparison below checks the sprint preset you already applied.

```bash
pm presets list
pm presets show software-sprint --json
pm presets diff software-sprint --strict
pm presets validate
```

### Unified `presets` flags

The bare `pm presets` command offers a single entry point for the read-only
surfaces via flags (the dedicated subcommands above remain available with
identical behavior):

| Flag | Description |
|---|---|
| `--list` | List all bundled workspace presets (same output as `pm presets list`). |
| `--diff <id>` | Compare the current workspace against the named preset (same as `pm presets diff <id>`); accepts `--strict` and `--json`. |
| `--custom <name>` | Export the current workspace config as a new preset definition (same as `pm presets export <name>`); accepts `--output`, `--display-name`, and `--json`. |

Specify exactly one of `--list`, `--diff`, or `--custom` per invocation.

### `presets apply` flags

`presets apply` accepts the shared `--force` / `--dry-run` / `--prefix` flags,
plus:

| Flag | Short | Description |
|---|---|---|
| `--with-seeds` | `-s` | Enroll the preset's starter items as managed artifacts, creating missing items and reconciling them with later bindings. |
| `--replace` | | Full-replace the `governance` / `validation` / `testing` trees with the preset's instead of deep-merging them. |

**Idempotency & safety.** `apply` is safe to re-run:

- Requires the host pm CLI minimum declared in `manifest.json` and the package
  peer dependency. Settings changes use the host-bound
  SDK audit lock and workspace history. Application awaits that commit before
  writing templates or creating seeds; an unavailable audit capability fails closed.
- `settings.json` is **deep-merged** by default — the preset's keys are layered
  over your existing settings, so unrelated config (telemetry, locks, etc.) is
  preserved. Apply and diff keep a tracker-owned prefix. An empty tracker with
  the untouched host default prefix can use the preset's prefix. Use
  `--prefix` to choose a different prefix explicitly. Existing item IDs stay
  the same.
- A settings conflict lists the paths and both values. Rerun the same command
  with `--keep-settings` to keep those settings or with `--use-preset-settings`
  to take the preset's values. Add `--force` if you also want to reconcile
  changed templates or seeds that the preset owns. Use `--keep-settings` with
  diff to compare that choice.
- `--replace` instead **swaps the `governance` / `validation` / `testing` trees
  wholesale** with the preset's trees — resetting omitted keys to host defaults
  and deriving named governance policies, for a clean reset. The host serializer
  preserves unrelated top-level settings. Omitted raw keys inside the three
  replaced trees are removed. Unowned top-level settings (`telemetry`, `locks`,
  …) remain preserved in both modes. `--replace` is the explicit choice to reset
  those three trees, including with `--keep-settings`.
- Existing templates are skipped only when their complete JSON documents already
  match. A non-force apply that would leave changed templates or managed seeds
  returns `stale_artifacts` (exit 2), naming their relative paths, before changing
  settings or history. Inspect the changes and use `--force` to reconcile them.
- Apply and diff share one desired-state planner for settings keys, complete
  template documents, managed seed content and seed ownership. A successful real
  apply verifies that complete postcondition before reporting success.
- `--dry-run` previews every settings merge/replace, template write, and seed
  item without writing workspace settings, templates, items or history. The host
  may acquire an audit lock; replacement normalization uses isolated public settings.

### Drift detection: `presets diff --strict`

`presets diff <id> --strict` reuses the diff logic but **exits non-zero (code
`4`)** when any managed artifact differs: settings keys, full template JSON
documents (including options and metadata), or managed seed contents. It prints what drifted (human summary, or the
full diff with `--json`) before exiting, so CI logs explain the failure. When
the workspace already matches the preset it exits `0`. Plain `presets diff`
(without `--strict`) reports structured drift with `templates.changed`, seed
missing/changed entries and an `artifacts` list of relative paths. Both diff forms
accept `--prefix`, `--replace` and `--with-seeds` to mirror application choices.
Invalid inputs still refuse with a typed error. Unreadable artifacts remain
named drift and can never produce a synchronized result.

### Exporting your own config: `presets export`

After you apply a preset and customize it, `pm presets export <name>` captures
the workspace settings and templates as a reusable JSON definition. Use
`--json` for JSON on stdout or `--output` to write a file.

This block exports the sprint workspace and checks the file in the same project.
In another project, preview the file before applying it.

```bash
pm presets export our-config --output sprint-export.preset.json --display-name "Our Team Config"
pm presets apply --file sprint-export.preset.json --dry-run
pm presets apply --file sprint-export.preset.json
pm presets diff --file sprint-export.preset.json --strict
```

`apply --file` takes `id_prefix`, `governance`, `validation` and `testing` and every
template. Other settings of the source workspace, such as an author, are named and not
applied. The same protection as for a bundled preset holds: a template or a setting that
somebody else wrote is refused, not replaced. `--with-seeds` belongs to the bundled
presets.

The exported document is `$schema: "pm-presets/exported-preset@1"` and records
`settings` + `templates`. Workspace-local `preset_artifacts` ownership is excluded;
a portable preset cannot adopt another tracker's item ids. **Custom item-field _values_ are not captured**:
custom scalar fields have no `pm create --<field>` setter today (pm-cli #97),
so the snapshot reconstructs the preset from settings + templates only.

**Managed seeds.** `--with-seeds` uses the host SDK client and active schema;
it needs neither a `pm` executable on PATH nor git. Stable preset/slot item ids
are recorded in `settings.preset_artifacts` and recovered from the host's verified
append-only workspace audit. Removing the settings record cannot hide stale or
missing seeds from diff. Older unmanaged starter items are not adopted implicitly. Once enrolled, later applies and
diffs include those seeds even without repeating `--with-seeds`; prefix changes
keep their established ids and update the controlled type/title/priority/tags/body
and explicit no-parent state. Existing item lifecycle and unrelated user metadata
remain host-owned. Reapplying matching content creates no duplicate seeds.
Seed plans use the native writer's type aliases, trimmed titles, named priorities,
canonical tag lists and body normalization. Equivalent authored values therefore
agree across apply, strict diff, stack previews and prerequisite plans.

Settings, template and seed writes share one apply admission. A preflight checks
overwrite conflicts before settings/history mutation. Native write failures exit
nonzero; completed audited writes remain recorded, and retrying reconciles artifacts
that were never written. Template ownership is recorded after the whole template
write succeeds, so a template written before a later failure in the same run is
unowned: a retry refuses it with `artifact_conflict` until you preserve, rename or
remove it. Seed reads use the SDK locator/parser and emit no usage/cache writes.

**Seeds and custom fields.** Starter items created by `--with-seeds` set only
**built-in** fields (`type`, `title`, `priority`, `tags`, `body`). Custom scalar
fields registered via `registerItemFields` still have no direct
`pm create --<field>` setter, so seed-only context lives in the item body.
Registered item-type options are supported through `--type-option`: the
agent-workflow templates persist `phase`, `mode`, and `model` this way while
leaving the core pm `status` field untouched. The kanban `Card` and
agent-workflow `AgentRun` seeds are created with their registered item types.

## Preset parameters

A preset can declare **typed parameters** once in a manifest and reference them
with `${param:<name>}` binding occurrences in its settings patch, template
options and seed items. One supplied value then reaches **every** declared
occurrence. The `startup-roadmap` preset uses `projectKey` to propose a prefix,
fill in roadmap template prose, and name its starter initiative. Apply keeps
the `demo-` prefix from the quick start.

Switch the demo project to the roadmap preset and create its starter item.
Use `--force` here to update the preset-owned `feature` template from the sprint.

```bash
pm presets apply startup-roadmap --param projectKey=acme --with-seeds --force
pm presets diff startup-roadmap --param projectKey=acme --with-seeds --strict
```

To read parameters from a file, save `{"projectKey":"acme"}` in a JSON file
and pass its path with `--params-file` in place of `--param`.

`pm presets show <id>` lists every declared parameter (type, constraints,
default, and whether it is still **unanswered**), and `presets diff <id>`
accepts the same `--param` flags so the drift preview resolves exactly like a
parameterized apply.

**Refusal contract.** All parameter input is validated once, before anything is
read or written, with typed exit-2 refusals:

- an unknown supplied name (`--param ghost=1`) is refused (`unknown_parameter`);
- a required parameter with neither a value nor a default is refused and every
  unanswered choice is listed (`unanswered_parameter`) — by `apply` and by a
  parameterized `diff`, while `show` keeps displaying the declaration;
- values that violate the declared pattern, enum or length bound are refused
  (`invalid_value`); control characters and line breaks never enter prose;
- joining values or surrounding text must not assemble new `${param:...}`
  syntax (`invalid_value`); parameter substitution never evaluates generated bindings;
- a binding that references a name the preset never declared is an authoring
  error and refuses (`unknown_binding`), as does a malformed `${param:...}`
  fragment (`malformed_binding`);
- all manifests validate bindings, including an explicit empty `parameters: []`;
  unresolved or malformed occurrences refuse before settings or template writes.

**Secrets.** A `secret` parameter accepts only an external environment reference,
for example `--param token=@DEPLOY_TOKEN`. Literal credentials are refused with
`invalid_secret_reference` (exit 2); keep values in the environment, never in a
params file or tracker. Secret defaults are forbidden.

Secret-reference bindings must occupy an entire value in the explicit
`settings.secret_references.<name>` map, for example
`secret_references: { deploy: "${param:token}" }`. That map stores pointers only;
it cannot receive credential values. Identifiers (`id_prefix`, seed
IDs), titles, tags, filenames, templates and other settings are public tracked
data; secret bindings there refuse at manifest projection, even without a
supplied value. References cannot be interpolated into a larger string.

Reference maps preserve accepted JSON names, including `__proto__` and
`constructor`, through resolution, previews and audited storage.
Once a reference map exists, the host audit protocol cannot add or change its
`__proto__` entry. Such updates refuse before writes; keep a stable reference
and rotate the external environment value.
Public templates and seeds require nonempty trimmed field names and refuse
`__proto__` before writes because supported host readers lose that field.
Existing templates that would lose option names refuse reads/exports with a
typed remedy instead of returning partial data. See the
[host evidence required to retire these guards](#retiring-host-sdk-compatibility-guards).

Apply stores **only `@DEPLOY_TOKEN`**, including in audited append-only history.
Dry-run, diff and parameter summaries display references, never credentials.
Static references such as `secret_references: { deploy: "@DEPLOY_TOKEN" }`
receive the same protection: diffs hide legacy credentials at those destinations.
SDK callers retain known legacy sensitivity in `WorkspaceSnapshot.secretSettingPaths`.
Diff combines those stored paths with incoming provenance before comparing: sensitive
prefixes refuse managed seed comparisons, and sensitive governance, validation or
testing paths refuse `--replace` with `invalid_secret_reference`. Ordinary comparisons
redact both sides of those locations, including when their JSON shapes differ.
Show may retain the authored occurrence for an unanswered declaration. Commands
do not read credential environment variables. A consuming integration calls
`resolveSecretReference("@DEPLOY_TOKEN")` only when the credential is needed;
that API returns the current environment value in memory without logging or
writing it. Missing or empty variables produce a privacy-safe typed refusal.
Rotating the external value requires no tracker change. There is no automatic
migration or rewrite of credentials already stored by older versions: revoke
those credentials and review affected tracker history separately.

Defaults and supplied public values share trimming and constraint checks; seed
previews resolve defaults before computing identities and ownership.

**One resolution, one read.** The unified apply reads your flags and params
file exactly once, resolves every parameter at that boundary, pre-validates the
preset's seed bindings, and threads the same effective values through the
settings merge, the template writes and the seed creation — editing the params
file mid-apply cannot split your workspace across two values.

**Ownership and recovery.** Existing template names and seed IDs require
recorded preset provenance before apply can change them. Templates installed
by versions that lacked provenance may need to be moved or removed before
re-applying. A collision with an unowned template or seed returns
`artifact_conflict` with its exact path or ID. `--force` reconciles owned
templates and seeds. A missing managed seed with retained history returns
`artifact_recovery_required` with a native `pm restore <id> <timestamp>` command
for its latest verified materialized state. Run that
command, inspect the restored item and retry; keep the history. Ownership metadata
stays workspace-local and is omitted from exported presets.

**Concurrent applies.** A real apply holds a workspace-scoped lock
(`.agents/pm/locks/`) across the audited settings mutation *and* the template
writes, so two concurrent parameterized applies can never leave the id prefix
of one invocation next to the template prose of another. Dry-runs skip the
preset apply lock. The host audit may create its own lock file and may refuse
on a read-only tracker. Dry-runs do not change preset artifacts.

Publication, stale recovery and release also hold an admission claim with a
unique per-process pathname. Cleanup targets that exact claim, so a delayed
reaper cannot unlink a replacement owner's claim. Live owners are never evicted
because of age. Automatic recovery requires a verified kernel/PID namespace and
a PID proven absent; unverifiable claims stay locked. Inspect abandoned claims
only after confirming their writers have stopped.

`--params-file` reads one regular JSON file, bounded to 64 KiB even if it grows
while being read. Missing, unreadable, nonregular and oversized files return
`invalid_params_file` with exit 2, without raw filesystem diagnostics.

The same engine backs every read path (`show`, `diff`, `plan`, `stack`,
`validate`): answered bindings resolve in every preview, while a declaration-mode
projection may keep the authored `${param:...}` occurrence for an unanswered parameter. See
[docs/params-example.md](https://github.com/unbraind/pm-presets/blob/main/docs/params-example.md) for the full authoring walkthrough.

## Preset templates and prefixes

Choose the preset for your workspace. After applying it, pass a template name
from its row to `pm create --template`. A tracker-owned prefix takes precedence
over the proposed prefix below. Use `--prefix` to choose a different prefix.

| Preset | Proposed prefix | Templates |
|---|---|---|
| `bug-triage` | `bug-` | `incident`, `hotfix-task`, `regression` |
| `indie-dev` | `indie-` | `idea`, `task` |
| `open-source` | `oss-` | `bug-report`, `feature-request`, `good-first-issue` |
| `software-sprint` | `sprint-` | `epic`, `feature`, `task`, `bug` |
| `startup-roadmap` | `road-` by default | `initiative`, `feature`, `milestone` |
| `kanban` | `kan-` | `card`, `expedite`, `blocked` |
| `agent-workflow` | `agent-` | `agent-task`, `eval-run`, `prompt-experiment` |

Kanban cards have columns `backlog`, `todo`, `in-progress`, `review` and
`done`. The `expedite` template starts a card in `todo` in the
`expedite` swimlane.

## Migration from legacy individual preset packages

If you previously installed individual preset packages, list them with
`pm package list --project`. Run `pm package uninstall NAME --project` for
each legacy entry, using its listed package name. Then install
`pm package install npm:pm-presets --project`.

The preset commands are identical — only the package name changed.

Preset setup handlers and `applyPreset` return `Promise<void>`; await their
completion before reading the updated configuration. Dry runs validate against
locked current settings and display a labeled preset patch without writing
settings or history. The host derives governance policies and canonical storage;
the patch is a proposed change, rather than a serialized final settings tree.
Replacement previews also list omitted existing owned trees and keys that the
host resets to defaults or preset policy, without printing their old values.
Templates are separate filesystem writes after the audited settings commit;
a later filesystem failure does not roll back that committed settings event.

## Simulate before applying

Run representative agent workflows before changing your workspace:

```bash
pm presets simulate bug-triage
pm presets simulate software-sprint --json
```

Suite version 1 applies the same bundled setup handler as `presets apply`, then
executes four workflows with the real local pm SDK:

| Scenario | Declared result |
| --- | --- |
| `create-task` | Task exists and is open |
| `claim-start` | Claimed Task is in progress |
| `close-without-evidence` | Refused for bug-triage; closed for other bundled presets |
| `close-with-evidence` | Closed with resolution, expected and actual result |

Expected governance refusals count as passing observations. Every report includes
expected and actual states, pass counts, omitted scenario IDs in `coverageGaps`,
and scope limitations. Selecting a subset does **not** establish full coverage.
Exit 4 means a mismatch or coverage gap; the report is printed before the error.
Unknown presets/scenarios and duplicate selections produce typed usage refusals
(exit 2) with remedies. Missing SDK support or worker failure uses exit 1.

The simulator accepts bundled IDs and scenario IDs only. It creates a new tracker
and home directory in a separate process, disables extension loading and telemetry,
and supplies no tracker paths, credentials, scripts or caller configuration to it.
It never installs into, reads, or writes the caller's tracker. Scratch files are
removed after success or failure. The CLI host may perform its normal runtime
bookkeeping before invoking an extension command.

Reports are reproducible for the same package, suite and supported host version:
random item IDs, timestamps, paths, durations and free-form SDK diagnostics are
excluded. Scenarios run in canonical order and each creates its own Task.
The bounded suite checks built-in Task lifecycle behavior; installed templates,
custom types, external integrations and real agent inference remain explicit
limitations. A passing simulation is not approval to apply a preset or a forecast
of your workspace's existing policies.

See [the SDK example](https://github.com/unbraind/pm-presets/blob/main/docs/simulation-example.md), including partial coverage and
handling typed refusals.

## Programmatic API

```typescript
import { PRESET_REGISTRY } from "pm-presets/registry";

for (const preset of PRESET_REGISTRY) {
  console.log(preset.id, preset.command, preset.governance);
}
```

## License

MIT

## Multi-agent merge safety

This repo tracks its project management in `.agents/pm/` and ships a committed `.gitattributes`
that maps those tracker artifacts to pm-cli's field-aware Git merge drivers, so concurrent-branch
tracker edits merge cleanly instead of hard-conflicting. Generated extension assets are excluded
from semantic merging, while their managed manifest retains key-level JSON merging.
Extension assets use Git's native `merge=text` attribute. Native `text`, `binary`, and
`union` drivers need no `merge.<name>.driver` registration; the prepare checks require
registration for every custom driver and verify native extension text merging in a real checkout.
The custom driver **definitions** live in per-clone Git config; `npm install` / `npm ci` wires them automatically via the `prepare` script, `scripts/prepare-merge-driver.ts`: a local launcher that delegates to the installed pm-ops export and is tested against an installer behavior contract. It runs pm-ops's installer, which calls `pm merge install` when the `pm` CLI is on `PATH` and skips with a notice when it is not. A production install of a clone (`npm ci --omit=dev`) has no `pm-ops`, so the launcher skips with one notice, while a stale or broken `pm-ops` fails the install. Registry installs of this package never run `prepare`. Being Node-based, it behaves identically on POSIX shells and Windows `cmd.exe`. To (re)run manually: `npm run merge:install`.

After merging a branch that touched `.agents/pm/`, reconcile any residual history-hash drift with
**`pm merge reconcile`**: preview with `pm merge reconcile --dry-run`, apply with
`pm merge reconcile --message "post-merge reconcile"`, then confirm with `pm validate`, which scans the
whole tracker and flags remaining history drift across **every** affected item (`pm merge reconcile`
itself lists each affected stream in its output; `pm history --verify <id>` spot-checks one item).
Reconciliation repairs receipts and history consistency; a successful validation does not
prove that every concurrent edit survived. Inspect the merged item values and merge receipts
before accepting the result. Keep existing history append-only; do not use history rewriting
as a substitute for reconciliation. See the authoritative
[pm-cli merge-safety guide](https://github.com/unbraind/pm-cli/blob/main/docs/MERGE_SAFETY.md).

## Without git

Preset listing, inspection, diff, validation, export, application, templates and
simulation work in plain directories as well as repositories. Simulation always
uses a disposable non-git tracker, with no git executable on its PATH. None of
these commands requires a Git repository. Upgrade planning, applying, retries and
rollback also work without git; they use the host SDK settings lock and history.

Capability plans also work without Git. Database hosts can compile plans from
their provider snapshots without a local tracker. Git-based release changelog
generation requires a repository and release tags.

Template listing, inspection and export use the host SDK's template inventory
and loader. User files shadow builtin names; invalid stored options refuse with
the SDK's expected error and a diagnostic that identifies the template and option
without echoing document contents. Export uses the loadable filename as its name.

### Retiring host SDK compatibility guards

The current host peer range is `>=2026.10.25`. The host repair commit and
supported host version range with the repair are pending. The canonical host
follow-up remains open and links the affected baseline.
[Host follow-up](https://github.com/unbraind/pm-presets/blob/main/.agents/pm/issues/pm-7km8.toon) ·
[Template source](https://github.com/unbraind/pm-cli/blob/6eb7e9ed3ecf4fe94a55f4c564f0e3065fc162de/src/sdk/templates.ts) ·
[Synonym source](https://github.com/unbraind/pm-cli/blob/6eb7e9ed3ecf4fe94a55f4c564f0e3065fc162de/src/core/item/type-synonyms.ts)

For each guard, record the host repair commit and supported host version range
that contains it. Link passing SDK template parse, save and show results and
real CLI JSON and TOON regression results on a non-Git tracker. Include the
tested host and extension versions, the minimum retained host, and packed npm
and Bun consumer results. Verify expected SDK error identity and CLI exit
codes and messages for missing names, invalid names and malformed documents.
Confirm that refusals leave the tracker and export destination unchanged.

**Version coverage for every guard.** Require the verified repaired range to
cover the entire declared host peer range before retiring any guard. Keep the
guard active if any supported host lacks the repair.

**Template create witness.** Run real `pm create --template` on a non-Git
tracker in JSON and TOON. Verify persisted defaults for supported own options,
explicit override and `--unset` precedence, and no item write on expected
refusals. Every row requires its listed CLI witness alongside its other
evidence.

[Host create handoff follow-up](https://github.com/unbraind/pm-presets/issues/259)

| Guard ID | What the adapter protects | Required CLI witness | Evidence required to retire it |
| --- | --- | --- | --- |
| `authored-native-keys` | Template and seed fields are checked before planning or writing. | `pm create --template` | Save and reload valid own option names, including `__proto__`, ordinary names and other Object.prototype names, with both string and string-list values. Confirm exact values and unchanged prototypes in storage and on readback, and trace the defaults through the host create handoff. The shared seed check requires equivalent seed-field evidence. Keep nonempty trimmed-name validation unless the supported write and read contracts guarantee lossless handling, including normalization collisions. |
| `stored-option-fidelity` | Show, both export forms and stack reads refuse partial native projections. | `pm create --template` | Read preexisting template documents through `loadCreateTemplateOptions` and `runTemplatesShow`. Compare exact own names and values with storage and with the CLI output in both formats. Cover prototype-shaped keys, ordinary controls and legacy whitespace names. Verify that accepted legacy options reach the created item as defaults. Any valid normalization must preserve data and any unsupported projection must fail explicitly. |
| `stable-template-read` | Reads fail closed if the stored document cannot be checked after the SDK returns. | `pm create --template` | Demonstrate a single authoritative host read that guarantees option fidelity, including when the file is replaced, removed or becomes unreadable during validation. Verify create refuses when the host cannot establish option fidelity. An option-copy repair alone leaves this guard necessary. |
| `builtin-inventory` | Show refuses builtin results absent from the builtin inventory. | `pm create --template` | Compare builtin show and load results with `runTemplatesList`. Reject absent inherited names such as `constructor` with the native not-found error, accept real builtins and preserve valid user templates that use inherited names or shadow builtins. Repeat list and show through the CLI and check that create uses the selected template or preserves the not-found refusal. |
| `seed-type-synonyms` | Seed normalization ignores host synonym results outside the declared type. | `pm create` | Check that `resolveTypeSynonym` returns the canonical string for matched synonyms and `undefined` for unmatched and inherited names. Verify case/whitespace handling, explicitly registered type precedence and the expected invalid-type error through real CLI create. |

When adding a host compatibility guard, put a `@host-sdk-retirement` marker
with its unique ID next to the guard and record the evidence for that ID here.

## Versioned preset upgrades

`pm presets upgrade plan --from vendor-v1.json --to vendor-v2.json --receipt upgrade.private.json`
compares two `{id, version, settings}` vendor patches with the current workspace.
It preserves local-only edits and requires explicit JSON-pointer decisions when
vendor and local changes conflict. `presets upgrade apply <receipt>` and
`presets upgrade rollback <receipt>` use the host's audited settings API, including
idempotent retries and stale-settings checks. Plans and command results use
compact TOON or `--json`; complete recovery settings remain in a private receipt.
Requires canonical SDK previews (host 2026.10.17+).

See the [complete upgrade example](https://github.com/unbraind/pm-presets/blob/main/docs/upgrade-example.md) for decisions,
recovery, typed SDK usage, refusal remedies and migration boundaries.

## Capability-negotiated plans

For example, use `pm presets plan kanban --with-seeds --json` to check a
kanban setup before applying it. The read-only planner checks the selected provider's operations and the SDK's
live workspace contracts. Required gaps produce exit status 2, stable
`missing_capability` codes and remedies; optional features are omitted as a
whole. A refused plan never authorizes partial application. No settings, items
or history are written by the planner.

Use `--composition composition.json` for a composed preset with atomic features
and `--target target.json` for the selected directory or database provider's
capability and workspace-contract snapshot. The same compiler evaluates both
backends. Database hosts supply their actual contracts; the backend label alone
never implies support. A snapshot is a planning input, not a connectivity,
authorization, schema-validity or transaction guarantee. Replan after provider
or extension changes. Existing apply/diff/export and audited replacement remain
the execution primitives; this command does not execute composed features.

SDK consumers import `compilePresetPlan`, `bundledPresetComposition`,
`summarizePresetPlan`, `PlanRefusal` and their types from `pm-presets`. The full
SDK plan includes every gap. CLI reports retain complete counts and at most
12 gaps within a 4 KiB detail budget, with `omittedGaps` showing truncation;
host output budgets/projection may reduce output further. Plans contain only
contract identifiers and decisions, never settings values or tracker content.
See [the composed preset example](https://github.com/unbraind/pm-presets/blob/main/docs/plan-example.md).

## Preview preset stacks

`pm presets stack --input stack.json --json` adapts selected catalog contributions
to the host's `ProjectProfileDefinition` and `planProfileApplication`. TOON is the
default; both formats retain ownership rows and bounded counts without stored
settings values, template bodies or seed bodies. Unresolved conflicts return
`ready: false`, `code: conflicts`, a remedy and exit 2. Identical contributions
share ownership; different values at the same identity require a listed owner.
Selection order and JSON formatting never determine precedence.

Each selection names a bundled `preset`. Boolean `settings` and `templates`
default to true; `seeds` defaults to false. Disable surfaces to compose disjoint
contributions. Settings ownership uses leaf JSON pointers, templates use their
name, and seeds use `type:title` as a catalog identity (not an existing item ID).
Choices map each conflicting pointer to a competing preset. Unknown, unused or
non-competing choices are refused. Arrays are atomic settings values.

The SDK exports `planPresetStack(pmRoot, sdk, input)`, `summarizePresetStack` and
typed `StackRefusal` errors. It accepts 1–7 unique selections and at most 128
choices (512 characters per pointer), rejects sparse arrays, unknown keys and
non-boolean flags, and bounds CLI JSON artifacts to 1 MiB. Settings previews
require canonical `includePreview` support (host 2026.10.17+). Core plans the
registered `id_prefix` config and templates; other governance, validation and
testing leaves use the host's audited dry-run normalization in an isolated,
mode-0700 scratch directory with a mode-0600 settings copy, removed in `finally`.
This avoids the host dry-run's workspace lock writes on the source. If normalization
would discard an explicit setting choice, `normalization_conflict` asks for
coherent owners. Custom item types/options remain owned by extension activation.

Preview works without git, including on read-only trackers, and writes no source
settings, items, templates, history, receipts or journals. Temporary normalization
files are removed on success or refusal. There is no stack apply/import/export/sync command.
Seed rows describe prospective catalog contributions, without claiming existing
items by title. Plans are observations, not transactions or replayable authority;
replan after peer changes. Target classifications always read current settings
and templates. See [the stack example](https://github.com/unbraind/pm-presets/blob/main/docs/stack-example.md).

SDK callers can await `computeDesiredPresetState`, `computePresetDiff`,
`computeParameterizedDiff` and `readWorkspaceSnapshot`; `requirePresetDefinition`
provides resolved bundled template/seed payloads. JSON and TOON commands use
these same APIs. SDK diff requires complete `templateDocuments` for every
declared template and an explicit `seedItems` inventory for seed comparisons;
summary-only definitions refuse. Final overrides and payloads must be resolved.
Legacy SDK settings projections remain redacted and cannot report synchronization
when application would reject their settings.

Development checks use `npm run check` for typechecking and `npm run lint` for
compiler-backed unused-local/parameter checks with the pinned TypeScript version.
