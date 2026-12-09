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
/**
 * Trim a template name and reject anything outside the on-disk grammar.
 *
 * Names must match `[A-Za-z0-9][A-Za-z0-9._-]{0,63}` because they become a file
 * name; a violation throws a `USAGE` {@link CommandError} quoting the bad input
 * rather than silently coercing it.
 *
 * @returns The trimmed name when it is valid.
 */
export declare function normalizeTemplateName(rawName: string): string;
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
export declare function storedTemplate(rawName: string, options: CreateTemplateOptions): StoredCreateTemplateDocument;
//# sourceMappingURL=template-document.d.ts.map