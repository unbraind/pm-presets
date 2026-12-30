import type { PresetSettingsPatch } from "./presets/shared.ts";
type Settings = Record<string, unknown>;
/** The three settings trees explicitly reset by replacement. */
export declare const REPLACE_SETTINGS_TREES: readonly ["governance", "validation", "testing"];
/** True for paths explicitly reset by replacement. */
export declare function replacedSetting(pointer: string): boolean;
/** Keep all conflicting leaves or report both choices before any write. */
export declare function choosePresetSettings(patch: PresetSettingsPatch, current: Settings | undefined, options: {
    keep: boolean;
    usePreset: boolean;
    replace: boolean;
    forcedOwnership?: Settings;
}): Promise<PresetSettingsPatch>;
export {};
//# sourceMappingURL=settings-choices.d.ts.map