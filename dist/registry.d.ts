/**
 * registry.ts — exposes all 7 presets to the pm CLI extension system.
 *
 * Each entry describes the preset's command name, flags, settings, and
 * templates so callers can enumerate them without running the command.
 */
export { SETTINGS as bugTriageSettings, TEMPLATES as bugTriageTemplates, runBugTriageSetup } from "./presets/bug-triage/index.ts";
export { SETTINGS as indieDevSettings, TEMPLATES as indieDevTemplates, runIndieDevSetup } from "./presets/indie-dev/index.ts";
export { SETTINGS as openSourceSettings, TEMPLATES as openSourceTemplates, runOpenSourceSetup } from "./presets/open-source/index.ts";
export { SETTINGS as softwareSprintSettings, TEMPLATES as softwareSprintTemplates, runSoftwareSprintSetup } from "./presets/software-sprint/index.ts";
export { SETTINGS as startupRoadmapSettings, TEMPLATES as startupRoadmapTemplates, PARAMETERS as startupRoadmapParameters, runStartupRoadmapSetup } from "./presets/startup-roadmap/index.ts";
export { SETTINGS as kanbanSettings, TEMPLATES as kanbanTemplates, ITEM_TYPES as kanbanItemTypes, runKanbanSetup } from "./presets/kanban/index.ts";
export { SETTINGS as agentWorkflowSettings, TEMPLATES as agentWorkflowTemplates, ITEM_TYPES as agentWorkflowItemTypes, runAgentWorkflowSetup } from "./presets/agent-workflow/index.ts";
import type { PresetParameterManifest } from "./params.ts";
/**
 * The bundled preset ids, as a closed union.
 *
 * Declaring these as literals rather than `string` is what lets the dispatch
 * table in `index.ts` be keyed exhaustively: adding a preset here without
 * wiring its setup handler (or wiring a handler for an id that does not exist)
 * becomes a compile error instead of a runtime "unknown preset".
 */
export type PresetId = "bug-triage" | "indie-dev" | "open-source" | "software-sprint" | "startup-roadmap" | "kanban" | "agent-workflow";
/**
 * Each bundled preset's typed parameter binding manifest (empty = no parameters).
 *
 * The single authoring source of truth: the catalog, apply path, diff and seed
 * resolution all read the declaration from here so a parameter is declared once
 * and resolved consistently through settings, templates and seeds.
 */
export declare const PRESET_PARAMETERS: Record<PresetId, PresetParameterManifest>;
/**
 * The static catalog entry for one preset, surfaced by `pm preset list`.
 *
 * Pure metadata (no behaviour): the id drives CLI commands, `command` is the
 * pm subcommand that applies the preset, and `templates` lists the template
 * names installed (without extension) so the catalog can be shown without
 * loading the full definitions.
 */
export interface PresetDescriptor {
    /** Stable identifier used in pm CLI commands (e.g. "bug-triage") */
    id: PresetId;
    /** Human-readable display name */
    displayName: string;
    /** Short description for `pm preset list` */
    description: string;
    /** The pm CLI command that applies this preset (e.g. "triage-setup") */
    command: string;
    /** Default id_prefix written to settings.json */
    idPrefix: string;
    /** Governance level: minimal | default | strict | custom */
    governance: "minimal" | "default" | "strict" | "custom";
    /** Template names this preset installs (without .json extension) */
    templates: string[];
}
/**
 * Every bundled preset with the command that installs it. Listing, lookup by id and validation all read it, so a preset
 * missing here is invisible; an entry without raw exports makes listing fail.
 */
export declare const PRESET_REGISTRY: PresetDescriptor[];
//# sourceMappingURL=registry.d.ts.map