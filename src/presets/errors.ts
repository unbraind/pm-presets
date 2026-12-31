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
export const EXIT_CODE = {
  GENERIC_FAILURE: 1,
  USAGE: 2,
  NOT_FOUND: 3,
} as const;

/**
 * Error whose `exitCode` pm's runtime treats as a handled non-zero exit.
 *
 * Extending `Error` with a numeric {@link exitCode} is the only shape the
 * runtime recognises as "cleanly handled"; throwing a plain `Error` instead
 * triggers the unhandled path that re-invokes the handler and exits with a
 * generic code. Defaults to {@link EXIT_CODE.GENERIC_FAILURE}.
 */
export class CommandError extends Error {
  /** Numeric exit code forwarded to `process.exitCode` by the pm runtime. */
  exitCode: number;
  constructor(message: string, exitCode: number = EXIT_CODE.GENERIC_FAILURE) {
    super(message);
    this.name = "CommandError";
    this.exitCode = exitCode;
  }
}

/** An unknown ID in the bundled preset catalog. */
export class UnknownPresetError extends CommandError {
  /** Point both SDK and CLI callers to the catalog. */
  readonly remedy = "Run pm presets list and choose a bundled preset ID.";

  constructor(id: string | undefined, available: readonly string[]) {
    super(`Unknown preset '${id ?? ""}'. Available: ${available.join(", ")}. Run \`pm presets list\` for details.`, EXIT_CODE.NOT_FOUND);
  }
}

/**
 * Report a refused settings write, and after an edit by hand also the way back.
 *
 * @param error - What the settings mutation threw.
 * @returns The failure to throw.
 */
export function settingsFailure(error: unknown): CommandError {
  const message = error instanceof Error ? error.message : String(error);
  const failure = new CommandError(`Audited preset settings failed: ${message}`);
  return message.includes("outside the audited mutation path") ? Object.assign(failure, {
    remedy: "Somebody edited settings.json by hand. Put its old content back, then make the change with pm config set, and run this command again.",
  }) : failure;
}
