/** Give changelog generation the complete pinned tracker view with current upstream attribution. */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { certifyCompleteListResult, parseBootstrapGlobalOptions } from "@unbrained/pm-cli/sdk";

const packagePath = fileURLToPath(new URL("../package.json", import.meta.url));
const require = createRequire(packagePath);
const manifest = require.resolve("@unbrained/pm-cli/package.json");
const { bin } = JSON.parse(readFileSync(manifest, "utf8")) as { bin: { pm: string } };
const args = process.argv.slice(2);
const tracker = resolve(parseBootstrapGlobalOptions(args).path ?? ".agents/pm");
const raw = execFileSync(process.execPath, [resolve(dirname(manifest), bin.pm), ...args], {
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
  env: {
    ...process.env,
    PM_PATH: existsSync(tracker) ? realpathSync.native(tracker) : tracker,
    PM_PRESETS_CHANGELOG_PACKAGE: packagePath,
  },
});

if (!args.includes("--strict-read")) {
  process.stdout.write(raw);
} else {
  const report: unknown = JSON.parse(raw);
  const { items } = certifyCompleteListResult(report);
  const foreignTags = new Set(["upstream", "upstream:unresolved"]);
  // An explicit release suppresses tagged-history replay for current upstream rows.
  // Keep the certified corpus complete so the generator can apply its own tag filters.
  const projected = items.map((item) => Array.isArray(item.tags) && item.tags.some((tag) => foreignTags.has(String(tag).trim().toLowerCase()))
    ? { ...item, release: item.release?.trim() ? item.release : "upstream" } : item);
  process.stdout.write(JSON.stringify({ ...(report as object), items: projected }));
}
