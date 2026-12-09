import type { CommandHandlerContext } from "@unbrained/pm-cli/sdk";
/**
 * The settings patch for the software-sprint preset.
 *
 * Default governance with warn-level enforcement and test results recorded to
 * items, suited to a sprint cadence; the default create type is `Task` and new
 * items are prefixed `sprint-`.
 */
export declare const SETTINGS: {
    id_prefix: string;
    governance: {
        preset: "default";
        create_default_type: string;
    };
    validation: {
        sprint_release_format: "warn";
    };
    testing: {
        record_results_to_items: true;
    };
};
/**
 * The templates the software-sprint preset installs: a sprint `bug`, an `epic`,
 * a `feature`, and a `task`, covering the work-item shapes a sprint board
 * needs.
 */
export declare const TEMPLATES: {
    "bug.json": import("../template-document.ts").StoredCreateTemplateDocument;
    "epic.json": import("../template-document.ts").StoredCreateTemplateDocument;
    "feature.json": import("../template-document.ts").StoredCreateTemplateDocument;
    "task.json": import("../template-document.ts").StoredCreateTemplateDocument;
};
/**
 * Command handler for the software-sprint setup command: delegates the
 * settings, templates, and next-steps to {@link applyPreset}.
 */
export declare function runSoftwareSprintSetup(context: CommandHandlerContext): Promise<void>;
//# sourceMappingURL=index.d.ts.map