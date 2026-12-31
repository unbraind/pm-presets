/**
 * Numeric exit codes mirroring the pm-cli SDK contract.
 *
 * Duplicated here rather than imported: a standalone-installed extension loads
 * only its own `dist/`, so `@unbrained/pm-cli` is not resolvable at runtime.
 * pm's command runtime only honours a thrown error's numeric `exitCode` (a plain
 * `Error` falls through to the unhandled path, which re-invokes the handler and
 * exits with a generic code), so these values are what make a clean non-zero
 * exit possible.
 */
export declare const EXIT_CODE: {
    readonly GENERIC_FAILURE: 1;
    readonly USAGE: 2;
    readonly NOT_FOUND: 3;
};
/**
 * Error whose `exitCode` pm's runtime treats as a handled non-zero exit.
 *
 * Extending `Error` with a numeric {@link exitCode} is the only shape the
 * runtime recognises as "cleanly handled"; throwing a plain `Error` instead
 * triggers the unhandled path that re-invokes the handler and exits with a
 * generic code. Defaults to {@link EXIT_CODE.GENERIC_FAILURE}.
 */
export declare class CommandError extends Error {
    /** Numeric exit code forwarded to `process.exitCode` by the pm runtime. */
    exitCode: number;
    constructor(message: string, exitCode?: number);
}
/** An unknown ID in the bundled preset catalog. */
export declare class UnknownPresetError extends CommandError {
    /** Point both SDK and CLI callers to the catalog. */
    readonly remedy = "Run pm presets list and choose a bundled preset ID.";
    constructor(id: string | undefined, available: readonly string[]);
}
/**
 * Report a refused settings write, and after an edit by hand also the way back.
 *
 * @param error - What the settings mutation threw.
 * @returns The failure to throw.
 */
export declare function settingsFailure(error: unknown): CommandError;
//# sourceMappingURL=errors.d.ts.map