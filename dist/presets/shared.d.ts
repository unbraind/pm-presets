/**
 * shared.ts — option/path helpers shared by every preset setup handler.
 *
 * These centralize two pm-cli integration details that are easy to get wrong:
 *
 *  1. `context.pm_root` already points at the `<project>/.agents/pm` storage
 *     directory (pm-cli's PM_DIRNAME is ".agents/pm"). Handlers must use it
 *     directly — joining another ".agents/pm" doubles the path.
 *
 *  2. pm-cli's loose extension-option parser camelCases flag long-names, so
 *     `--dry-run` arrives in `options` as `dryRun` (not `dry-run`). We read the
 *     camelCase key first and fall back to the kebab-case key for safety.
 */
import type { PresetTemplateMap } from "./template-document.ts";
import type * as PmSdk from "@unbrained/pm-cli/sdk";
import type { CommandHandlerContext, PmSettings } from "@unbrained/pm-cli/sdk";
import { type PresetParameterManifest } from "../params.ts";
export { CommandError, EXIT_CODE } from "./errors.ts";
export { normalizeTemplateName, storedTemplate } from "./template-document.ts";
export type { CreateTemplateOptions, PresetTemplateMap, StoredCreateTemplateDocument, TemplateOptionValue } from "./template-document.ts";
type JsonObject = Record<string, unknown>;
/**
 * The settings fragment a preset layers onto a workspace's `settings.json`.
 *
 * The governance / validation / testing trees are owned by the preset and are
 * either deep-merged over the existing settings or, under `--replace`, reset
 * to the patch and host defaults. The host owns canonical storage and the
 * preservation of unrecognized stored fields.
 */
export type PresetSettingsPatch = Pick<PmSettings, "id_prefix"> & {
    /** External credential references only; values resolve at consumption, never during apply. */
    secret_references?: Record<string, string>;
    /** Named governance presets own their derived knobs; custom presets specify overrides. */
    governance?: Partial<PmSettings["governance"]>;
    /** Validation policies accepted by the installed SDK; governance owns mirrored fields. */
    validation?: Partial<PmSettings["validation"]>;
    /** Test execution and evidence settings accepted by the installed SDK. */
    testing?: Partial<PmSettings["testing"]>;
};
export type { TemplatesListResult, TemplatesShowResult } from "@unbrained/pm-cli/sdk";
/** Resolve the `.agents/pm` storage directory for the active workspace. */
export declare function resolvePmDir(context: CommandHandlerContext): string;
/** Read a boolean flag, tolerating both camelCase and kebab-case keys. */
export declare function readBooleanOption(options: Record<string, unknown>, ...keys: string[]): boolean;
/** Read a string flag, tolerating both camelCase and kebab-case keys. */
export declare function readStringOption(options: Record<string, unknown>, ...keys: string[]): string | undefined;
/**
 * Merge a preset settings patch, optionally full-replacing the governance /
 * validation / testing trees rather than deep-merging them.
 *
 * Pure and unit-tested. Other top-level keys (e.g. `id_prefix`, unrelated user
 * config) are always deep-merged so unrelated settings are never dropped.
 */
export declare function mergePresetSettings(existing: JsonObject, patch: JsonObject, replace: boolean): JsonObject;
/**
 * Apply one preset's settings and templates to the workspace on disk.
 *
 * Merges (or, under `--replace`, swaps owned trees) against the settings read
 * under the host's audit lock, then writes the templates the preset ships
 * — unless `--dry-run`, which prints the planned result instead. Honours
 * `--force` to reconcile an existing preset-owned template, and `--prefix` to override
 * the preset's `id_prefix`. Throws `NOT_FOUND` when no initialized pm workspace
 * is present, with the expected settings path in the message.
 */
export declare function applyPreset(context: CommandHandlerContext, input: {
    label: string;
    /** Bundled id used to maintain the complete managed seed inventory. */
    presetId?: string;
    settings: PresetSettingsPatch;
    templates: PresetTemplateMap;
    nextSteps: string[];
    warning?: string;
    /** Typed parameter manifest; supplied values resolve through it before any write. */
    parameters?: PresetParameterManifest;
}): Promise<void>;
/** Resolve template reads through the existing package-or-host SDK loader. */
export declare function loadTemplateSdk(): Pick<typeof PmSdk, "runTemplatesList" | "runTemplatesShow" | "loadCreateTemplateOptions">;
/** List SDK templates with invocation globals and the active tracker taking precedence. */
export declare function runTemplatesList(context: CommandHandlerContext): Promise<PmSdk.TemplatesListResult>;
/** Show an SDK template without wrapping its expected-error refusal. */
export declare function runTemplatesShow(context: CommandHandlerContext): Promise<PmSdk.TemplatesShowResult>;
//# sourceMappingURL=shared.d.ts.map