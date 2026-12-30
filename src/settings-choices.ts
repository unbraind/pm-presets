/** Resolve local settings collisions before applying the rest of a preset. */
import { initialPresetSettings } from "./artifact-ownership.ts";
import { artifactValuesEqual, ownArtifact } from "./desired-state.ts";
import { ParameterRefusal, collectSecretSettingPaths } from "./params.ts";
import type { PresetSettingsPatch } from "./presets/shared.ts";

type Settings = Record<string, unknown>;
/** The three settings trees explicitly reset by replacement. */
export const REPLACE_SETTINGS_TREES = ["governance", "validation", "testing"] as const;

/** True for paths explicitly reset by replacement. */
export function replacedSetting(pointer: string): boolean {
  return REPLACE_SETTINGS_TREES.some((tree) => pointer === `/${tree}` || pointer.startsWith(`/${tree}/`));
}

/** Keep all conflicting leaves or report both choices before any write. */
export async function choosePresetSettings(
  patch: PresetSettingsPatch,
  current: Settings | undefined,
  options: { keep: boolean; usePreset: boolean; replace: boolean; forcedOwnership?: Settings },
): Promise<PresetSettingsPatch> {
  if (options.keep && options.usePreset) throw new ParameterRefusal("artifact_conflict", "Choose either --keep-settings or --use-preset-settings.");
  if (!current || options.usePreset) return patch;
  const baseline = await initialPresetSettings();
  const sensitive = [...collectSecretSettingPaths(current, []), ...collectSecretSettingPaths(patch, [])];
  const conflicts: string[] = [];
  /** Resolve the fields the patch actually writes, treating arrays as a single value. */
  function choose(candidate: unknown, existing: unknown, initial: unknown, keys: string[]): unknown {
    if (artifactValuesEqual(candidate, existing) || existing === undefined || artifactValuesEqual(initial, existing)) return candidate;
    if (isSettingsObject(candidate) && isSettingsObject(existing)) {
      return Object.fromEntries(Object.entries(candidate).map(([key, value]) => [
        key, choose(value, ownArtifact(existing, key), ownArtifact(initial as Settings | undefined, key), [...keys, key]),
      ]));
    }
    const pointer = "/" + keys.map((key) => key.replaceAll("~", "~0").replaceAll("/", "~1")).join("/");
    if (options.keep) return existing;
    if (ownArtifact(options.forcedOwnership, `settings.json#${pointer}`) === true) return candidate;
    const dotted = keys.join(".");
    const redact = sensitive.some((key) => key === dotted || key.startsWith(`${dotted}.`) || dotted.startsWith(`${key}.`));
    conflicts.push(`settings.json#${pointer}: current ${redact ? "[redacted]" : JSON.stringify(existing)}, preset ${redact ? "[redacted]" : JSON.stringify(candidate)}`);
    return candidate;
  }
  const settings = Object.fromEntries(Object.entries(patch).map(([key, value]) => [
    key, key === "id_prefix" || (options.replace && replacedSetting(`/${key}`)) ? value
      : choose(value, ownArtifact(current, key), ownArtifact(baseline, key), [key]),
  ])) as PresetSettingsPatch;
  if (conflicts.length) throw new ParameterRefusal(
    "artifact_conflict",
    `Conflicting settings:\n${conflicts.join("\n")}\nRetry the same command with --keep-settings to keep the current values, or --use-preset-settings to take the preset values.`,
  );
  return settings;
}

/** Identify JSON objects whose keys can be merged individually. */
function isSettingsObject(value: unknown): value is Settings {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
