/** Construct built-in template documents independently of the preset registry. */
import { CommandError, EXIT_CODE } from "./errors.ts";

/** A single template option value: a literal, or a list of literals. */
export type TemplateOptionValue = string | string[];
/** Template options keyed by option name, each a string or string list. */
export type CreateTemplateOptions = Record<string, TemplateOptionValue>;

/**
 * The JSON shape of a template file written under `.agents/pm/templates/`, and
 * of the builtin templates defined in code. Timestamps are the epoch sentinel
 * for builtins so they sort below user-created templates.
 */
export interface StoredCreateTemplateDocument {
  name: string;
  created_at: string;
  updated_at: string;
  options: CreateTemplateOptions;
}

/** Template documents keyed by their filenames. */
export type PresetTemplateMap = Record<string, StoredCreateTemplateDocument>;

const TEMPLATE_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const BUILTIN_TEMPLATE_TIMESTAMP = "1970-01-01T00:00:00.000Z";

/**
 * Trim a template name and reject anything outside the on-disk grammar.
 *
 * Names must match `[A-Za-z0-9][A-Za-z0-9._-]{0,63}` because they become a file
 * name; a violation throws a `USAGE` {@link CommandError} quoting the bad input
 * rather than silently coercing it.
 *
 * @returns The trimmed name when it is valid.
 */
export function normalizeTemplateName(rawName: string): string {
  const name = rawName.trim();
  if (!TEMPLATE_NAME_PATTERN.test(name)) {
    throw new CommandError(
      `Invalid template name "${rawName}". Expected 1-64 characters matching [A-Za-z0-9][A-Za-z0-9._-]*.`,
      EXIT_CODE.USAGE
    );
  }
  return name;
}

/**
 * Build a {@link StoredCreateTemplateDocument} for a builtin template.
 *
 * Stamps both timestamps with the epoch sentinel (so builtins sort below
 * user-created templates) and runs the options through
 * {@link sortTemplateOptions} for a stable, diff-friendly key order.
 *
 * @param rawName - Unvalidated name; normalized here.
 * @param options - The template's option map.
 * @returns A builtin document with sentinel timestamps and sorted options.
 */
export function storedTemplate(
  rawName: string,
  options: CreateTemplateOptions
): StoredCreateTemplateDocument {
  const name = normalizeTemplateName(rawName);
  return {
    name,
    created_at: BUILTIN_TEMPLATE_TIMESTAMP,
    updated_at: BUILTIN_TEMPLATE_TIMESTAMP,
    options: sortTemplateOptions(options),
  };
}

/** Sort template options for deterministic stored documents. */
function sortTemplateOptions(options: CreateTemplateOptions): CreateTemplateOptions {
  return Object.fromEntries(
    Object.entries(options).sort(([left], [right]) => left.localeCompare(right))
  ) as CreateTemplateOptions;
}
