/**
 * pm-presets — all 7 official pm-cli workspace presets in one package.
 *
 * Each preset registers a setup command with the pm CLI extension API.
 * Install this package once and get all presets:
 *
 *   pm install github.com/unbraind/pm-presets --project
 *
 * Available commands after installation:
 *   pm triage-setup      # bug-triage preset
 *   pm indie-setup       # indie-dev preset
 *   pm oss-setup         # open-source preset
 *   pm sprint-setup      # software-sprint preset
 *   pm roadmap-setup     # startup-roadmap preset
 *   pm kanban-setup      # kanban preset
 *   pm agent-setup       # agent-workflow preset
 *
 * Plus a unified, read-only management surface:
 *   pm presets list                 # enumerate presets + what each configures
 *   pm presets show <id>            # full definition of one preset
 *   pm presets diff <id>            # workspace vs preset differences
 *   pm presets validate             # validate all bundled presets parse/load
 *   pm presets apply <id>           # scaffold a preset into this workspace
 */
import { runBugTriageSetup } from "./presets/bug-triage/index.js";
import { runIndieDevSetup } from "./presets/indie-dev/index.js";
import { runKanbanSetup, ITEM_TYPES as kanbanItemTypes } from "./presets/kanban/index.js";
import { runAgentWorkflowSetup, ITEM_TYPES as agentWorkflowItemTypes } from "./presets/agent-workflow/index.js";
import { runOpenSourceSetup } from "./presets/open-source/index.js";
import { applyPreset, resolvePmDir, readBooleanOption, readStringOption, runTemplatesList, runTemplatesShow } from "./presets/shared.js";
import { runSoftwareSprintSetup } from "./presets/software-sprint/index.js";
import { runStartupRoadmapSetup } from "./presets/startup-roadmap/index.js";
import { PRESET_PARAMETERS, PRESET_REGISTRY } from "./registry.js";
import { registerPlanCommand } from "./plan-command.js";
import { registerStackCommand } from "./stack-command.js";
import { registerUpgradeCommands } from "./upgrade-command.js";
import { buildListRows, requirePresetDefinition, requireValidPresets, validateAllPresets, } from "./catalog.js";
import { computeParameterizedDiff, readStoredTemplates, readWorkspaceSnapshot } from "./diff.js";
import { readPresetFile, withStoredTimes } from "./preset-file.js";
import { buildExportedPreset, readWorkspaceSettings, readWorkspaceTemplates, } from "./export.js";
import { parameterSafeApi } from "./command-errors.js";
import { ParameterRefusal, parseParameterFlagEntries, readSuppliedParameterValues } from "./params.js";
import { resolvePresetApplication, contextWithResolvedParameters } from "./apply-command.js";
import * as fs from "node:fs";
import { PRESET_HANDLERS } from "./setup.js";
import { simulatePreset } from "./simulation.js";
// Drift exit code for `presets diff --strict`. Distinct from GENERIC(1)/
// USAGE(2)/NOT_FOUND(3) so CI can tell "drifted" from "command failed".
const EXIT_CODE_DRIFT = 4;
// Mirror the SDK EXIT_CODE contract (see ./presets/shared.ts) so the unified
// `presets` command can throw clean, typed non-zero exits without importing it.
const EXIT_CODE_USAGE = 2;
const EXIT_CODE_NOT_FOUND = 3;
// A thrown error only yields a clean non-zero exit (no double-invocation) when
// it carries a numeric `exitCode`. Standalone-installed extensions can't import
// the SDK's EXIT_CODE at runtime, so mirror the contract locally.
class PresetError extends Error {
    exitCode;
    constructor(message, exitCode = 1) {
        super(message);
        this.name = "PresetError";
        this.exitCode = exitCode;
    }
}
// pm-cli's loose-option matcher (extension-command-options.ts) only recognizes
// flag definitions whose `long`/`short` include their dash prefixes. Declaring
// `long: "dry-run"` (no `--`) makes the flag invisible to `--help` AND rejected
// at parse time as "Unknown option". Always include the prefixes.
// Shared parameter flags: `--param` is repeatable (`k=v` entries accumulate) and
// `--params-file` reads a JSON object. Supplied names must be declared by the
// preset's typed parameter manifest; unknown or unanswered values refuse
// before any write with a typed exit-2 refusal.
const PARAM_FLAGS = [
    {
        long: "--param",
        value_name: "<name>=<value>",
        value_type: "string",
        repeatable: true,
        description: "Supply a declared preset parameter (repeatable); see `pm presets show <id>` for the manifest.",
    },
    {
        long: "--params-file",
        value_name: "<file>",
        value_type: "string",
        description: "Read supplied parameter values from a JSON object file (same names as --param).",
    },
];
/** Keep workspace settings that conflict with an incoming patch. */
const KEEP_SETTINGS_FLAG = {
    long: "--keep-settings", value_type: "boolean", description: "Keep conflicting workspace settings and apply the remaining preset changes.",
};
const COMMON_FLAGS = [
    {
        long: "--force",
        short: "-f",
        value_type: "boolean",
        description: "Reconcile changed settings, templates and starter items with recorded preset ownership.",
    },
    {
        long: "--dry-run",
        short: "-n",
        value_type: "boolean",
        description: "Preview artifacts without writing preset settings, templates or items; the host audit may still create its lock file.",
    },
    {
        long: "--prefix",
        short: "-p",
        value_name: "<prefix>",
        value_type: "string",
        description: "Override the id_prefix written to settings.json.",
    },
    KEEP_SETTINGS_FLAG,
    { long: "--use-preset-settings", value_type: "boolean", description: "Use the preset values for conflicting settings." },
    ...PARAM_FLAGS,
];
/** Use a preset of your own instead of a bundled one. */
const FILE_FLAG = {
    long: "--file", value_name: "<file>", value_type: "string",
    description: "Use a preset that `pm presets export` wrote, instead of a preset id.",
};
// `presets apply` additionally accepts --with-seeds to create starter items
// and --replace to full-replace (rather than deep-merge) the owned settings trees.
const APPLY_FLAGS = [
    ...COMMON_FLAGS,
    FILE_FLAG,
    {
        long: "--with-seeds",
        short: "-s",
        value_type: "boolean",
        description: "Enroll starter items in managed preset state (built-in fields only; see #97).",
    },
    {
        long: "--replace",
        value_type: "boolean",
        description: "Full-replace the governance/validation/testing settings trees with the preset's (clean reset) instead of deep-merging. Other settings are still preserved.",
    },
];
// `presets diff` additionally accepts --strict for CI drift detection and the
// parameter flags so the preview mirrors a parameterized apply.
const DIFF_FLAGS = [
    FILE_FLAG,
    KEEP_SETTINGS_FLAG,
    {
        long: "--strict",
        value_type: "boolean",
        description: "Exit non-zero (4) when the workspace is NOT in sync with the preset (drift detection for CI/compliance).",
    },
    ...PARAM_FLAGS,
    { long: "--with-seeds", value_type: "boolean", description: "Include managed starter-item contents in the desired-state comparison." },
    { long: "--prefix", value_name: "<prefix>", value_type: "string", description: "Compare against the same prefix override as apply." },
    { long: "--replace", value_type: "boolean", description: "Compare replacement settings semantics." },
];
// `presets export` writes to a file or stdout and can carry a display name.
const EXPORT_FLAGS = [
    {
        long: "--output",
        short: "-o",
        value_name: "<file>",
        value_type: "string",
        description: "Write the exported preset definition to a file instead of stdout.",
    },
    {
        long: "--display-name",
        value_name: "<name>",
        value_type: "string",
        description: "Human-readable display name for the exported preset (defaults to the id).",
    },
];
// The bare `presets` command unifies the read-only surfaces behind flags so
// users can run `pm presets --list`, `pm presets --diff <id>`, or `pm presets
// --custom <name>` from a single entry point. The subcommands (`presets list`,
// `presets diff`, `presets export`) remain available with identical behavior.
const PRESETS_FLAGS = [
    { long: "--with-seeds", value_type: "boolean", description: "With --diff: compare managed starter-item contents." },
    { long: "--prefix", value_name: "<prefix>", value_type: "string", description: "With --diff: use the same prefix override as apply." },
    KEEP_SETTINGS_FLAG,
    { long: "--replace", value_type: "boolean", description: "With --diff: compare replacement settings semantics." },
    {
        long: "--list",
        value_type: "boolean",
        description: "List all bundled workspace presets with what each configures.",
    },
    {
        long: "--diff",
        value_name: "<preset>",
        value_type: "string",
        description: "Compare the current pm workspace against the named preset and report differences.",
    },
    {
        long: "--custom",
        value_name: "<name>",
        value_type: "string",
        description: "Export the current workspace config (settings + templates) as a new preset definition.",
    },
    {
        long: "--strict",
        value_type: "boolean",
        description: "With --diff: exit non-zero (4) when the workspace is NOT in sync with the preset.",
    },
    {
        long: "--output",
        short: "-o",
        value_name: "<file>",
        value_type: "string",
        description: "With --custom: write the exported preset definition to a file instead of stdout.",
    },
    {
        long: "--display-name",
        value_name: "<name>",
        value_type: "string",
        description: "With --custom: human-readable display name for the exported preset (defaults to the name).",
    },
    ...PARAM_FLAGS,
];
/**
 * Local stand-in for the SDK's `defineExtension` identity helper.
 *
 * Declared here rather than imported so this package keeps a type-only
 * dependency on `@unbrained/pm-cli` and adds no runtime module edge. The
 * generic constraint is the SDK's own, so the extension object is contract-
 * checked against {@link ExtensionModule} exactly as the imported helper would.
 */
const defineExtension = (module) => module;
/** Evaluate drift using the same options and reporting for both CLI entrypoints. */
/** The file that --file names, or nothing for a bundled preset. Exactly one of both must be named. */
function presetFileOption(ctx, presetId) {
    const file = readStringOption(ctx.options, "file");
    // An empty value is a path that is missing, for example an unset variable in CI, and never the wish for a bundled preset.
    if (file === undefined && ctx.options.file !== undefined)
        throw new PresetError("--file needs the path of an exported preset.", 2);
    if ((file === undefined) === (presetId === undefined))
        throw new PresetError("Name either a preset id (see `pm presets list`) or a --file, and not both.", 2);
    return file === undefined ? undefined : readPresetFile(file);
}
/** Compare the workspace with a bundled preset or a file. With --strict a difference is printed and ends the command with the drift code. */
async function runPresetDiff(ctx, presetId) {
    const supplied = readSuppliedParameterValues(ctx.options);
    const exported = presetFileOption(ctx, presetId);
    const definition = exported?.definition ?? requirePresetDefinition(presetId, supplied);
    const snapshot = await readWorkspaceSnapshot(resolvePmDir(ctx), ctx.sdk?.client);
    if (exported)
        definition.templateDocuments = withStoredTimes(exported.definition.templateDocuments, snapshot.templateDocuments);
    const result = await computeParameterizedDiff(definition, exported ? [] : PRESET_PARAMETERS[definition.id], supplied, snapshot, { withSeeds: readBooleanOption(ctx.options, "withSeeds", "with-seeds"), prefix: readStringOption(ctx.options, "prefix"), replace: readBooleanOption(ctx.options, "replace"), keepSettings: readBooleanOption(ctx.options, "keepSettings", "keep-settings") });
    const strict = readBooleanOption(ctx.options, "strict");
    if (strict && !result.inSync) {
        // Drift detected. Print the diff (respecting --json) so CI logs show
        // WHAT drifted, then exit non-zero with a dedicated drift code (4).
        // `--json` is host-owned; read it from ctx.global.
        const json = ctx.global?.json === true;
        if (json) {
            console.log(JSON.stringify(result, null, 2));
        }
        else {
            const { settingsToAdd, settingsToChange, templatesMissing } = result.summary;
            console.error(`Workspace is NOT in sync with preset '${definition.id}': ` +
                `${settingsToAdd} setting(s) to add, ${settingsToChange} to change, ` +
                `${templatesMissing} template(s) missing. Drifted artifacts: ${result.artifacts.join(", ")}`);
        }
        throw new PresetError(`Workspace drifted from preset '${definition.id}'.`, EXIT_CODE_DRIFT);
    }
    return result;
}
export default defineExtension({
    activate(api) {
        api = parameterSafeApi(api);
        registerUpgradeCommands(api);
        registerPlanCommand(api);
        registerStackCommand(api);
        // ── bug-triage ──────────────────────────────────────────────────────────
        api.registerCommand({
            name: "triage-setup",
            description: "Apply the bug-triage preset: strict governance for production incidents, hotfixes, and root-cause tracking.",
            flags: COMMON_FLAGS,
            run: runBugTriageSetup,
        });
        // ── indie-dev ───────────────────────────────────────────────────────────
        api.registerCommand({
            name: "indie-setup",
            description: "Apply the indie-dev preset: minimal-ceremony workspace for solo developers and personal projects.",
            flags: COMMON_FLAGS,
            run: runIndieDevSetup,
        });
        // ── open-source ─────────────────────────────────────────────────────────
        api.registerCommand({
            name: "oss-setup",
            description: "Apply the open-source preset: issue triage, milestone releases, and contributor-friendly templates.",
            flags: COMMON_FLAGS,
            run: runOpenSourceSetup,
        });
        // ── software-sprint ─────────────────────────────────────────────────────
        api.registerCommand({
            name: "sprint-setup",
            description: "Apply the software-sprint preset: sprint-based workflow with epics, features, tasks, and bugs.",
            flags: COMMON_FLAGS,
            run: runSoftwareSprintSetup,
        });
        // ── startup-roadmap ─────────────────────────────────────────────────────
        api.registerCommand({
            name: "roadmap-setup",
            description: "Apply the startup-roadmap preset: investor-grade milestones, strategic initiatives, and quarterly planning.",
            flags: COMMON_FLAGS,
            run: runStartupRoadmapSetup,
        });
        // ── kanban ──────────────────────────────────────────────────────────────
        api.registerCommand({
            name: "kanban-setup",
            description: "Apply the kanban preset: continuous-flow board (backlog/ready/in-progress/review/done) with card templates.",
            flags: COMMON_FLAGS,
            run: runKanbanSetup,
        });
        // ── agent-workflow ────────────────────────────────────────────────────
        api.registerCommand({
            name: "agent-setup",
            description: "Apply the agent-workflow preset: AI agent project management with delegated agent runs, prompt experiments, and eval suites.",
            flags: COMMON_FLAGS,
            run: runAgentWorkflowSetup,
        });
        // Register the kanban board columns as custom item types via the schema API.
        if (typeof api.registerItemTypes === "function") {
            api.registerItemTypes(kanbanItemTypes);
            api.registerItemTypes(agentWorkflowItemTypes);
        }
        // ── unified presets entry point: --list / --diff / --custom ────────────
        // A single command that dispatches to the read-only surfaces via flags,
        // complementing the dedicated `presets list|show|diff|export` subcommands.
        api.registerCommand({
            name: "presets",
            action: "presets",
            description: "Unified presets surface: --list shows presets, --diff <id> compares the workspace, --custom <name> exports the current workspace as a preset.",
            examples: [
                "pm presets --list",
                "pm presets --diff software-sprint",
                "pm presets --custom our-config",
                "pm presets --custom our-config --output our-config.preset.json",
            ],
            flags: PRESETS_FLAGS,
            run: async (ctx) => {
                const options = ctx.options ?? {};
                const list = readBooleanOption(options, "list");
                const diffId = readStringOption(options, "diff");
                const customRaw = options["custom"];
                if (typeof customRaw === "string" && customRaw.trim().length === 0) {
                    throw new PresetError("presets --custom requires a non-empty preset name.", EXIT_CODE_USAGE);
                }
                const customName = readStringOption(options, "custom");
                if (!list && !diffId && !customName) {
                    throw new PresetError("`presets` requires one of --list, --diff <preset>, or --custom <name>.", EXIT_CODE_USAGE);
                }
                // Disallow mixing dispatch flags: the surfaces have different outputs.
                const chosen = [list, Boolean(diffId), Boolean(customName)].filter(Boolean).length;
                if (chosen > 1) {
                    throw new PresetError("Specify only one of --list, --diff, or --custom at a time.", EXIT_CODE_USAGE);
                }
                if (!diffId && (parseParameterFlagEntries(options.param).length > 0
                    || [options.paramsFile, options["params-file"]].some((value) => value !== undefined && value !== null))) {
                    throw new ParameterRefusal("invalid_param_flag", "Use parameter inputs only with --diff <preset>, presets apply, or a setup command.");
                }
                if (list) {
                    return {
                        presets: buildListRows(),
                        count: PRESET_REGISTRY.length,
                    };
                }
                if (diffId) {
                    return runPresetDiff(ctx, diffId);
                }
                // --custom <name>: export the current workspace as a preset definition.
                // Whitespace-only names are rejected above (before readStringOption),
                // and readStringOption itself returns undefined for empty/whitespace, so
                // `customName` here is a non-empty trimmed string.
                const name = customName;
                const pmDir = resolvePmDir(ctx);
                const settings = readWorkspaceSettings(pmDir);
                if (!settings) {
                    throw new PresetError("No readable settings.json in " + pmDir + ". Run 'pm init' (and apply a preset) first.", EXIT_CODE_NOT_FOUND);
                }
                return readWorkspaceTemplates(pmDir).then((templates) => {
                    const exported = buildExportedPreset({
                        name: name.trim(),
                        displayName: readStringOption(options, "displayName", "display-name"),
                        settings,
                        templates,
                    });
                    const output = readStringOption(options, "output");
                    if (output) {
                        const serialized = JSON.stringify(exported, null, 2) + "\n";
                        fs.writeFileSync(output, serialized, "utf8");
                        console.log("Exported preset '" + exported.id + "' (" + exported.templates.length + " template(s)) to " + output);
                        return undefined;
                    }
                    return exported;
                });
            },
        });
        // ── unified presets list / show / diff / validate / apply ────────────────
        api.registerCommand({
            name: "presets list",
            action: "presets-list",
            description: "List all bundled workspace presets with what each configures (governance, item types, templates).",
            examples: ["pm presets list", "pm presets list --json"],
            run: () => ({
                presets: buildListRows(),
                count: PRESET_REGISTRY.length,
            }),
        });
        api.registerCommand({
            name: "presets show",
            action: "presets-show",
            description: "Print the full definition of one preset: settings patch, templates, and custom item types.",
            examples: ["pm presets show software-sprint", "pm presets show kanban --json"],
            arguments: [
                { name: "preset", required: true, description: "Preset id (see `pm presets list`)." },
            ],
            run: (ctx) => requirePresetDefinition(ctx.args?.[0]),
        });
        api.registerCommand({
            name: "presets diff",
            action: "presets-diff",
            description: "Compare the current pm workspace (settings + installed templates) against a preset and report differences.",
            examples: [
                "pm presets diff software-sprint",
                "pm presets diff bug-triage --json",
                "pm presets diff bug-triage --strict",
                "pm presets diff --file our-config.preset.json --strict",
            ],
            arguments: [
                { name: "preset", required: false, description: "Preset id (see `pm presets list`); needed without --file." },
            ],
            flags: DIFF_FLAGS,
            run: async (ctx) => {
                return runPresetDiff(ctx, ctx.args?.[0]);
            },
        });
        api.registerCommand({
            name: "presets export",
            action: "presets-export",
            description: "Snapshot the CURRENT workspace's settings + templates as a reusable preset definition (JSON) to stdout or a file.",
            examples: [
                "pm presets export our-config",
                "pm presets export our-config --output our-config.preset.json",
                'pm presets export our-config --display-name "Our Team Config"',
            ],
            arguments: [
                {
                    name: "name",
                    required: true,
                    description: "Id for the exported preset definition.",
                },
            ],
            flags: EXPORT_FLAGS,
            run: (ctx) => {
                const name = ctx.args?.[0];
                if (typeof name !== "string" || name.trim().length === 0) {
                    throw new PresetError("presets export requires a preset name argument.", 2);
                }
                const pmDir = resolvePmDir(ctx);
                const settings = readWorkspaceSettings(pmDir);
                if (!settings) {
                    throw new PresetError(`No readable settings.json in ${pmDir}. Run \`pm init\` (and apply a preset) first.`, 3);
                }
                return readWorkspaceTemplates(pmDir).then((templates) => {
                    const exported = buildExportedPreset({
                        name: name.trim(),
                        displayName: readStringOption(ctx.options, "displayName", "display-name"),
                        settings,
                        templates,
                    });
                    const output = readStringOption(ctx.options, "output");
                    if (output) {
                        const serialized = `${JSON.stringify(exported, null, 2)}\n`;
                        fs.writeFileSync(output, serialized, "utf8");
                        console.log(`Exported preset '${exported.id}' (${exported.templates.length} template(s)) to ${output}`);
                        return undefined;
                    }
                    // No --output: return the definition so pm renders it as the command
                    // result. With `--json` pm emits clean, pipeable JSON (no trailing
                    // result block); use `--output` for a verbatim file on disk.
                    return exported;
                });
            },
        });
        api.registerCommand({
            name: "presets validate",
            action: "presets-validate",
            description: "Validate that all bundled presets parse and load correctly.",
            examples: ["pm presets validate", "pm presets validate --json"],
            run: () => requireValidPresets(validateAllPresets()),
        });
        api.registerCommand({
            name: "presets simulate",
            action: "presets-simulate",
            description: "Execute reproducible agent workflows in an isolated synthetic tracker before applying a preset.",
            examples: ["pm presets simulate bug-triage", "pm presets simulate indie-dev --json"],
            arguments: [{ name: "preset", required: true, description: "Bundled preset id." }],
            flags: [{ long: "--scenarios", value_name: "<ids>", value_type: "string", description: "Comma-separated scenario ids; omitted workflows are explicit coverage gaps." }],
            run: (ctx) => {
                const selection = ctx.options?.["scenarios"];
                const report = simulatePreset({
                    preset: ctx.args?.[0] ?? "",
                    scenarios: typeof selection === "string" ? selection.split(",").map((id) => id.trim()).filter(Boolean) : undefined,
                });
                if (!report.ok) {
                    console.log(JSON.stringify(report));
                    throw new PresetError("Simulation has mismatches or coverage gaps; run the complete suite and inspect the observations.", 4);
                }
                return report;
            },
        });
        api.registerCommand({
            name: "presets apply",
            action: "presets-apply",
            description: "Apply a workspace preset by id (e.g. `pm presets apply kanban`). Run `pm presets list` to see all ids.",
            examples: [
                "pm presets apply kanban",
                "pm presets apply software-sprint --dry-run",
                "pm presets apply bug-triage --with-seeds",
                "pm presets apply bug-triage --force",
                "pm presets apply --file our-config.preset.json",
            ],
            arguments: [
                { name: "preset", required: false, description: "Preset id (see `pm presets list`); needed without --file." },
            ],
            flags: APPLY_FLAGS,
            run: async (ctx) => {
                // ONE boundary before any write: the preset id, every parameter value
                // AND the seed bindings resolve/refuse here — a bad seed can never
                // leave a half-applied preset, and the params file is read exactly once.
                const exported = presetFileOption(ctx, ctx.args?.[0]);
                if (exported) {
                    const { definition, ignoredSettings } = exported;
                    if (ignoredSettings.length)
                        console.log(`Not applied, because a preset does not own them: ${ignoredSettings.join(", ")}`);
                    await applyPreset(ctx, { label: definition.displayName, settings: definition.settings,
                        templates: withStoredTimes(definition.templateDocuments, readStoredTemplates(resolvePmDir(ctx)).templateDocuments),
                        nextSteps: definition.templates.map(({ name }) => `pm create --template ${name} --title "..."`) });
                    return;
                }
                const application = resolvePresetApplication(ctx);
                const handler = PRESET_HANDLERS[application.definition.id];
                await handler(contextWithResolvedParameters(ctx, application));
            },
        });
        // ── create-template runtime ─────────────────────────────────────────────
        // pm create --template resolves through a package-owned "templates show"
        // command. pm-presets provides the handler for templates it installs so
        // presets work without requiring users to install a second package.
        api.registerCommand({
            name: "templates",
            action: "templates-list",
            description: "List create templates installed in this pm workspace.",
            run: runTemplatesList,
        });
        api.registerCommand({
            name: "templates list",
            action: "templates-list",
            description: "List create templates installed in this pm workspace.",
            run: runTemplatesList,
        });
        api.registerCommand({
            name: "templates show",
            action: "templates-show",
            description: "Show a create template installed in this pm workspace.",
            arguments: [
                {
                    name: "name",
                    required: true,
                    description: "Template name.",
                },
            ],
            run: runTemplatesShow,
        });
    },
});
// Re-export public API
export { PRESET_REGISTRY } from "./registry.js";
export { collectPresetParameterIssues, projectPresetDefinition } from "./catalog.js";
export { simulatePreset, SimulationRefusal, PRESET_SCENARIOS } from "./simulation.js";
export { comparePresetUpgrade, planPresetUpgrade, executePresetUpgrade, parseUpgradeReceipt, summarizePresetUpgrade, UpgradeRefusal } from "./upgrade.js";
export { compilePresetPlan, bundledPresetComposition, summarizePresetPlan, PlanRefusal } from "./plan.js";
export { planPresetStack, summarizePresetStack, StackRefusal } from "./stack.js";
export { ParameterRefusal, isSecretReference, resolveSecretReference, assertResolvedParameterValues, buildParameterViews, collectParameterValues, collectSecretSettingPaths, parseParameterFlagEntries, parseParamsFile, readSuppliedParameterValues, redactSecretValues, redactSecretValuesDeep, resolveParameterValues, resolveParameterizedPreset, resolveSeedsWithParameters, resolveSettingsWithParameters, resolveTemplatesWithParameters, validateParameterManifest, } from "./params.js";
export { PRESET_PARAMETERS } from "./registry.js";
export { resolvePresetApplication, contextWithResolvedParameters } from "./apply-command.js";
export { resolvedSeedsForPreset } from "./seeds.js";
export { computeDesiredPresetState, compareDesiredPresetState } from "./desired-state.js";
export { computePresetDiff, computeParameterizedDiff, readWorkspaceSnapshot } from "./diff.js";
export { requirePresetDefinition } from "./catalog.js";
//# sourceMappingURL=index.js.map