/** Child-process and package-copy fixtures shared by the installed command suites. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, realpathSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import type { TestContext } from "node:test";
import { copyFixturePackageJson } from "../../scripts/fixture-package-json.ts";
import { tempRoot, tempWorkspace } from "./workspace.ts";

const hostCli = resolve("node_modules/@unbrained/pm-cli/dist/cli.js");

/** Copy the actual package entrypoints and built artifacts into a disposable workspace. */
export function installBuiltPreset(pmRoot: string): void {
  const extension = join(pmRoot, "extensions", "pm-presets");
  mkdirSync(extension, { recursive: true });
  copyFixturePackageJson(resolve("package.json"), join(extension, "package.json"));
  for (const file of ["manifest.json", "dist"]) {
    cpSync(resolve(file), join(extension, file), { recursive: true });
  }
}

/** Install and invoke an unpacked preset using the actual CLI with no git on PATH. */
export async function installedCliWorkspace(t: TestContext, prefix: string) {
  const { root, pmRoot } = await tempWorkspace(t, prefix);
  installBuiltPreset(pmRoot);
  return {
    root, pmRoot,
    run(args: readonly string[], status = 0) {
      const result = spawnSync(process.execPath, [hostCli, "--pm-path", pmRoot, ...args], {
        cwd: root, encoding: "utf8",
        env: {
          HOME: root, USERPROFILE: root, XDG_CONFIG_HOME: root, XDG_CACHE_HOME: root,
          PATH: "", GIT_CEILING_DIRECTORIES: tmpdir(), PM_TELEMETRY_DISABLED: "1", PM_SENTRY_DISABLED: "1", DO_NOT_TRACK: "1",
        },
      });
      assert.equal(result.status, status, result.stdout + result.stderr);
      return result;
    },
  };
}

/** Run a native SDK scenario in a fresh process without inherited VCS access. */
export function runSdkScenario(t: TestContext, kind: "seeds" | "templates", scenario: string): void {
  const root = tempRoot(t, kind === "seeds" ? "presets-seeds-sdk-" : "presets-template-sdk-");
  const result = spawnSync(process.execPath, [join(import.meta.dirname, "..", "fixtures", `${kind}-sdk.ts`), scenario, root], {
    encoding: "utf8",
    env: { ...process.env, ...(kind === "seeds" ? { PM_PATH: join(root, ".agents", "pm") } : {}),
      PATH: "", GIT_CEILING_DIRECTORIES: tmpdir(), PM_TELEMETRY_DISABLED: "1", PM_SENTRY_DISABLED: "1" },
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
}

/** Copy the files under test and wire their dependencies in a disposable package copy. */
export function stagePackageFixture(repo: string, root: string, files: readonly string[]): void {
  for (const file of files) {
    const target = join(root, file);
    mkdirSync(dirname(target), { recursive: true });
    const source = join(repo, file);
    if (file === "package.json") copyFixturePackageJson(source, target);
    else cpSync(source, target, { recursive: true });
  }
  symlinkSync(realpathSync(join(repo, "node_modules")), join(root, "node_modules"), process.platform === "win32" ? "junction" : "dir");
}

/** Decode the scenario arguments shared by child-process SDK fixtures. */
export function sdkScenarioContext(argv: readonly string[]) {
  const [scenario, root] = argv.slice(2);
  assert.ok(root);
  return { scenario, root, pmRoot: join(root, ".agents", "pm") };
}
