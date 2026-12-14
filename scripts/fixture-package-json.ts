/** Keep disposable package manifests independent of published release tags. */
import { readFileSync, writeFileSync } from "node:fs";

/** Copy a manifest while excluding the release-tag selections owned by its source repository. */
export function copyFixturePackageJson(source: string, target: string, version?: string): void {
  const manifest = JSON.parse(readFileSync(source, "utf8")) as {
    version?: string;
    pmChangelog?: { publishedSectionOverrides?: unknown };
  };
  delete manifest.pmChangelog?.publishedSectionOverrides;
  if (version !== undefined) manifest.version = version;
  writeFileSync(target, JSON.stringify(manifest, null, 2) + "\n");
}
