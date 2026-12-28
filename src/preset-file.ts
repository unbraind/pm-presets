/**
 * preset-file.ts — read a file that `pm presets export` wrote, so that `apply` and `diff` can use it.
 *
 * A file comes from another workspace and perhaps from another person. Nothing
 * of it is trusted: only the settings that a preset may own are taken, and
 * every other setting of the source workspace is named, not applied.
 */

import { CommandError, EXIT_CODE } from "./presets/errors.ts";
import { readBoundedInputFile } from "./input-file.ts";
import type { ExportedPreset } from "./export.ts";
import { projectTemplateView, type PresetDefinition } from "./catalog.ts";
import { artifactValuesEqual } from "./desired-state.ts";
import { storedTemplate, type PresetSettingsPatch, type PresetTemplateMap } from "./presets/shared.ts";

/** An exported preset as large as this holds hundreds of templates. */
const MAX_FILE_BYTES = 1_048_576;
/** The settings that a preset owns; the same ones that the bundled presets set. */
const OWNED_SETTINGS = ["id_prefix", "governance", "validation", "testing"] as const;

/** A preset from a file, ready for apply and diff. */
export interface PresetFile {
  definition: PresetDefinition & { templateDocuments: PresetTemplateMap };
  /** Settings of the source workspace that a preset does not own, so that they are not applied. */
  ignoredSettings: string[];
}

/** What a template can hold; pm refuses to load any other value. */
const isOptionValue = (value: unknown): boolean => typeof value === "string" || Array.isArray(value) && value.every((entry) => typeof entry === "string");

/** Whether a value is a plain JSON object. */
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Refuse a file, with the reason and the way to a good one. */
function refuse(file: string, reason: string): never {
  throw new CommandError(`Cannot use ${file} as a preset: ${reason}. Write a new file with \`pm presets export <name> --output <file>\`.`, EXIT_CODE.USAGE);
}

/**
 * Read and check an exported preset.
 *
 * @param file - Path of the file.
 * @returns The preset and the settings that were left out.
 */
export function readPresetFile(file: string): PresetFile {
  let text: string;
  try { text = readBoundedInputFile(file, MAX_FILE_BYTES); }
  catch { return refuse(file, "it is no readable file of at most 1 MiB"); }
  let parsed: unknown;
  try { parsed = JSON.parse(text); }
  catch { return refuse(file, "it is no JSON"); }
  if (!isRecord(parsed) || parsed.$schema !== "pm-presets/exported-preset@1") return refuse(file, "it has no $schema \"pm-presets/exported-preset@1\"");
  const { id, displayName, settings, templates } = parsed as Partial<Record<keyof ExportedPreset, unknown>>;
  if (typeof id !== "string" || !id.trim() || typeof displayName !== "string" || !isRecord(settings) || typeof settings.id_prefix !== "string"
    || !Array.isArray(templates) || !templates.every((template) => isRecord(template) && typeof template.name === "string" && isRecord(template.options))) {
    return refuse(file, "id, displayName, settings.id_prefix or templates are missing or have another type");
  }
  if (!(templates as ExportedPreset["templates"]).every(({ options }) => Object.values(options).every(isOptionValue))) return refuse(file, "a template option is neither text nor a list of texts");
  const documents = (templates as ExportedPreset["templates"]).map(({ name, options }) => storedTemplate(name, options));
  // Some file systems do not tell "Review" and "review" apart.
  if (new Set(documents.map(({ name }) => name.toLowerCase())).size !== documents.length) return refuse(file, "two templates have the same name, not counting upper and lower case");
  const patch = Object.fromEntries(OWNED_SETTINGS.filter((key) => Object.hasOwn(settings, key)).map((key) => [key, settings[key]])) as unknown as PresetSettingsPatch;
  return {
    definition: {
      // The union names the bundled presets. This id only labels the output, and the prefix keeps it apart from a bundled
      // preset of the same name, whose starter items the workspace may have.
      id: `file:${id.trim()}` as PresetDefinition["id"], displayName, description: `Exported preset from ${file}`, command: "presets apply --file", idPrefix: settings.id_prefix, governance: "custom",
      settings: patch, templates: documents.map(projectTemplateView), templateDocuments: Object.fromEntries(documents.map((document) => [`${document.name}.json`, document])), itemTypes: [], parameters: [],
    },
    ignoredSettings: Object.keys(settings).filter((key) => !(OWNED_SETTINGS as readonly string[]).includes(key)).sort(),
  };
}

/**
 * Give the templates of a preset file the times that the workspace has for them.
 *
 * An export does not have the times when a template was written. For a template
 * with the same options they say nothing about a difference, neither for diff
 * nor for apply.
 *
 * @param templates - The templates of the file.
 * @param present - The stored templates of the workspace by file name.
 * @returns The templates to compare and to apply.
 */
export function withStoredTimes(templates: PresetTemplateMap, present: Readonly<Record<string, unknown>> = {}): PresetTemplateMap {
  return Object.fromEntries(Object.entries(templates).map(([name, document]) => {
    const stored = Object.hasOwn(present, name) ? present[name] : undefined;
    if (!isRecord(stored) || !artifactValuesEqual(stored.options, document.options)) return [name, document];
    // A damaged template can lack a time; the other one still counts.
    const times = Object.fromEntries(["created_at", "updated_at"].filter((key) => typeof stored[key] === "string").map((key) => [key, stored[key]]));
    return [name, { ...document, ...times }];
  }));
}
