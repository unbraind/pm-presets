/**
 * preset-file.ts — read a file that `pm presets export` wrote, so that `apply` and `diff` can use it.
 *
 * A file comes from another workspace and perhaps from another person. Nothing
 * of it is trusted: only the settings that a preset may own are taken, and
 * every other setting of the source workspace is named, not applied.
 */
import { type PresetDefinition } from "./catalog.ts";
import { type PresetTemplateMap } from "./presets/shared.ts";
/** A preset from a file, ready for apply and diff. */
export interface PresetFile {
    definition: PresetDefinition & {
        templateDocuments: PresetTemplateMap;
    };
    /** Settings of the source workspace that a preset does not own, so that they are not applied. */
    ignoredSettings: string[];
}
/**
 * Read and check an exported preset.
 *
 * @param file - Path of the file.
 * @returns The preset and the settings that were left out.
 */
export declare function readPresetFile(file: string): PresetFile;
//# sourceMappingURL=preset-file.d.ts.map