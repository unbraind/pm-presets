import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, cpSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { stripToolEnv } from "../scripts/tool-env.ts";
import { testTime } from "./support/depth.ts";
import { snapshotFiles, tempRoot, tempWorkspace } from "./support/workspace.ts";

const packageRoot = resolve(import.meta.dirname, "..");

/** Write an input to a disposable package or tracker. */
function put(root: string, file: string, contents: string): void {
  const path = join(root, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
}

/** Run a fixture tool without inheriting Git identity or package credentials. */
function run(root: string, command: string, args: string[], extra: NodeJS.ProcessEnv = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    timeout: testTime(60000),
    env: {
      ...stripToolEnv(process.env, (key) => /^(?:GIT_|PM_(?:PATH|GLOBAL_PATH)|NODE_TEST_CONTEXT$)/i.test(key)),
      HOME: root, USERPROFILE: root, XDG_CONFIG_HOME: root, XDG_CACHE_HOME: root,
      GIT_CONFIG_GLOBAL: join(root, "fixture-git-config"), GIT_CONFIG_NOSYSTEM: "1",
      PM_TELEMETRY_DISABLED: "1", PM_SENTRY_DISABLED: "1", ...extra,
    },
  });
  assert.ifError(result.error);
  return result;
}

/** Require the fixture launcher to be in the gate's declared scope. */
function requireScriptInventory(): void {
  const { coverageGate } = JSON.parse(readFileSync(join(packageRoot, "package.json"), "utf8")) as { coverageGate: { sources: string[] } };
  assert.ok(coverageGate.sources.includes("scripts"), "The gate must inventory release scripts");
}

/** Execute the real published launcher using fixture inputs. */
function script(root: string, name: string, args: string[] = [], extra: NodeJS.ProcessEnv = {}) {
  requireScriptInventory();
  return run(root, process.execPath, [join(packageRoot, "scripts", name), ...args], extra);
}

/** Verify both the process status and its observable diagnostic. */
function verdict(result: ReturnType<typeof run>, status: number, message: RegExp): void {
  const output = result.stdout + result.stderr;
  assert.equal(result.status, status, output);
  assert.match(output, message);
}

/** Run Git with an explicit fixture identity. */
function git(root: string, ...args: string[]): string {
  const result = run(root, "git", ["-c", "user.name=Contributor", "-c", "user.email=contributor@example.invalid", ...args]);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

test("V8 coverage combines child counters and requires every nested script except its runner", (t) => {
  const root = tempRoot(t, "presets-coverage-gate-");
  const config = {
    sources: ["src", "scripts"], tests: ["tests/fixture.test.ts"],
    thresholds: { lines: 100, branches: 100, functions: 100 }, ignore: [] as string[],
  };
  /** Save the manifest for the fixture runner. */
  const saveConfig = () => put(root, "package.json", JSON.stringify({ type: "module", coverageGate: config }));
  saveConfig();
  put(root, "src/entry.ts", "export function entry() { return 1; }\n");
  put(root, "scripts/tests/child.ts", "if (process.argv[2] === \"left\") console.log(\"left\"); else console.log(\"right\");\n");
  put(root, "tests/fixture.test.ts", `
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { entry } from "../src/entry.ts";
test("separate executions", () => {
  assert.equal(entry(), 1);
  for (const value of ["left", "right"]) {
    const child = spawnSync(process.execPath, ["scripts/tests/child.ts", value], { encoding: "utf8", timeout: 5000 });
    assert.equal(child.status, 0, child.stderr);
    assert.equal(child.stdout.trim(), value);
  }
});
`);
  const gate = join(root, "scripts", "coverage-gate.ts");
  copyFileSync(join(packageRoot, "scripts", "coverage-gate.ts"), gate);
  const covered = run(root, process.execPath, [gate]);
  verdict(covered, 0, /2 source file\(s\) reported/);
  const report = readFileSync(join(root, "coverage", "lcov.info"), "utf8");
  assert.deepEqual([...report.matchAll(/^SF:(.+)$/gm)].map((match) => match[1]).sort(), ["scripts/tests/child.ts", "src/entry.ts"]);
  put(root, "scripts/tests/unused.ts", "throw new Error(\"unused\");\n");
  verdict(run(root, process.execPath, [gate]), 1, /scripts\/tests\/unused\.ts/);
  config.ignore = ["scripts/tests/unused.ts"];
  saveConfig();
  verdict(run(root, process.execPath, [gate]), 1, /release scripts cannot be excluded/);
  config.ignore = [];
  for (const name of ["lines", "branches", "functions"] as const) {
    config.thresholds = { lines: 100, branches: 100, functions: 100, [name]: 99 };
    saveConfig();
    verdict(run(root, process.execPath, [gate]), 1, /thresholds must be 100/);
  }
});

test("production audit runs real npm offline and propagates lookup and manifest errors", (t) => {
  const root = tempRoot(t, "presets-audit-fixture-");
  put(root, "package.json", JSON.stringify({ name: "audit-fixture", version: "1.0.0" }));
  const offline = { npm_config_offline: "true" };
  verdict(script(root, "audit-prod.ts", [], offline), 1, /requires an existing lockfile|EAUDITNOLOCK/);
  put(root, "package-lock.json", JSON.stringify({
    name: "audit-fixture", version: "1.0.0", lockfileVersion: 3,
    packages: { "": { name: "audit-fixture", version: "1.0.0" } },
  }));
  verdict(script(root, "audit-prod.ts", [], offline), 0, /0 vulnerabilities/);
  const missingNpm = script(root, "audit-prod.ts", [], { ...offline, PATH: root });
  assert.ok(missingNpm.status !== null && missingNpm.status !== 0, missingNpm.stdout + missingNpm.stderr);
  assert.match(missingNpm.stderr, /\S/u, "missing npm must report a diagnostic");
});

test("lint and duplication launchers propagate real diagnostics", (t) => {
  const root = tempRoot(t, "presets-quality-fixture-");
  symlinkSync(join(packageRoot, "node_modules"), join(root, "node_modules"), "junction");
  put(root, "package.json", JSON.stringify({ name: "quality-fixture", type: "module", duplicationGate: { threshold: 0 } }));
  put(root, "src/quality.ts", "/** A documented fixture. */\nexport const quality = 1;\n");
  assert.equal(script(root, "lint.ts").status, 0);
  verdict(script(root, "duplication-gate.ts"), 0, /0% duplicated/);
  put(root, "src/quality.ts", "export const quality: any = 1;\n");
  verdict(script(root, "lint.ts"), 1, /Use a precise type/);
  put(root, "package.json", JSON.stringify({ name: "quality-fixture", type: "module" }));
  verdict(script(root, "duplication-gate.ts"), 1, /has no `duplicationGate` block/);
});

test("changelog reader preserves a complete native list and attributes upstream rows", async (t) => {
  const { root, client } = await tempWorkspace(t, "presets-reader-fixture-");
  const { item: local } = await client.create({ type: "Issue", title: "Local work" });
  const { item: upstream } = await client.create({ type: "Issue", title: "Upstream work", tags: "upstream" });
  const { item: released } = await client.create({ type: "Issue", title: "Earlier upstream work", tags: "upstream:unresolved", release: "2026.12.1" });
  const args = ["list", "--all", "--full", "--no-truncate", "--output-budget", "unbounded", "--output-limit", "unbounded", "--json"];
  const raw = script(root, "changelog-item-reader.ts", args);
  assert.equal(raw.status, 0, raw.stderr);
  const strict = script(root, "changelog-item-reader.ts", [...args, "--strict-read"]);
  assert.equal(strict.status, 0, strict.stderr);
  const report = JSON.parse(strict.stdout) as { items: { id: string; release?: string }[] };
  assert.deepEqual(new Map(report.items.map(({ id, release }) => [id, release])),
    new Map([[local.id, undefined], [upstream.id, "upstream"], [released.id, "2026.12.1"]]));
  verdict(script(root, "changelog-item-reader.ts", ["--help", "--strict-read"]), 1, /SyntaxError/);
  const bad = script(root, "changelog-item-reader.ts", ["--pm-path", join(root, "missing"), ...args, "--strict-read"]);
  assert.equal(bad.status, 1, bad.stdout + bad.stderr);
});

test("public validation reads a real disposable Git snapshot and refuses invalid inputs", async (t) => {
  const { root, pmRoot, client } = await tempWorkspace(t, "presets-public-check-");
  const temp = tempRoot(t, "presets-public-extraction-");
  const env = { TMPDIR: temp, TMP: temp, TEMP: temp };
  await client.create({ type: "Issue", title: "Public fixture" });
  git(root, "init", "-q");
  git(root, "add", ".agents/pm/settings.json", ".agents/pm/issues", ".agents/pm/history");
  git(root, "commit", "-qm", "Public tracker fixture");
  git(root, "update-ref", "refs/remotes/origin/main", "HEAD");
  for (const name of ["validate-plan-public.ts", "validate-stack-public.ts"]) {
    const valid = script(root, name, [], env);
    assert.equal(valid.status, 0, valid.stderr);
    const report = JSON.parse(valid.stdout) as { items: number; plans: number; unchanged: boolean; gitDirectory: boolean };
    assert.equal(report.items, 1);
    assert.ok(report.plans > 0);
    assert.equal(report.unchanged, true);
    assert.equal(report.gitDirectory, false);
    verdict(script(root, name, ["missing-ref"], env), 1, /Public tracker archive must succeed/);
  }
  verdict(script(root, "validate-plan-public.ts", [git(root, "rev-parse", "HEAD^{tree}")], env), 1, /Public tracker ref must name a commit/);
  assert.deepEqual(readdirSync(temp), [], "all archive scratch directories must be cleaned");
  verdict(script(root, "validate-upgrade-copy.ts"), 1, /Provide an exported public tracker directory/);
  const beforeUpgrade = snapshotFiles(pmRoot);
  const upgrade = script(root, "validate-upgrade-copy.ts", [root], env);
  assert.equal(upgrade.status, 0, upgrade.stderr);
  const report = JSON.parse(upgrade.stdout) as { items: number; trackerFilesChanged: number; planRetriesIdentical: boolean; unresolved: { ready: boolean }; resolved: { ready: boolean } };
  assert.equal(report.items, 1);
  assert.equal(report.trackerFilesChanged, 0);
  assert.equal(report.planRetriesIdentical, true);
  assert.equal(report.unresolved.ready, false);
  assert.equal(report.resolved.ready, true);
  assert.deepEqual(snapshotFiles(pmRoot), beforeUpgrade, "SDK read caches belong only in the overlay");
  assert.equal(git(root, "status", "--porcelain", "--untracked-files=no"), "");
  symlinkSync(join(pmRoot, "settings.json"), join(pmRoot, "linked-settings"));
  verdict(script(root, "validate-upgrade-copy.ts", [root], env), 1, /Exported tracker cannot contain symbolic links/);
  assert.deepEqual(readdirSync(temp), [], "upgrade overlays must be cleaned after success and failure");
});

test("closeout launcher accepts a plain tracker and rejects false delivered attribution", async (t) => {
  const { root, client } = await tempWorkspace(t, "presets-closeout-gate-");
  await client.create({ type: "Issue", title: "Local issue" });
  const { item } = await client.create({ type: "Issue", title: "Unresolved host issue", tags: "upstream:unresolved" });
  verdict(script(root, "verify-closeout-attribution.ts"), 0, /remain outside completed work/);
  await client.update(item.id, { status: "closed", closeReason: "Fixture closeout" });
  verdict(script(root, "verify-closeout-attribution.ts", [".agents/pm"]), 1, /unresolved upstream work cannot be attributed as delivered/);
});

test("fixture manifests retain versions unless explicitly replaced and drop published overrides", (t) => {
  const root = tempRoot(t, "presets-manifest-copy-");
  const staged = join(root, "stage");
  mkdirSync(staged);
  const fixture = join(root, "fixture");
  mkdirSync(fixture);
  const input = join(root, "package.json");
  put(root, "package.json", JSON.stringify({ type: "module", version: "1.2.3", pmChangelog: { publishedSectionOverrides: { "1.2.3": "v1.2.3" } } }));
  const moduleUrl = new URL("../scripts/fixture-package-json.ts", import.meta.url).href;
  const source = `import { copyFixturePackageJson } from ${JSON.stringify(moduleUrl)};
copyFixturePackageJson(process.argv[1], process.argv[2]);
copyFixturePackageJson(process.argv[1], process.argv[3], "4.5.6");
`;
  requireScriptInventory();
  const result = run(root, process.execPath, ["--input-type=module", "-e", source, input, join(staged, "package.json"), join(fixture, "package.json")]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(readFileSync(join(staged, "package.json"), "utf8")), { type: "module", version: "1.2.3", pmChangelog: {} });
  assert.deepEqual(JSON.parse(readFileSync(join(fixture, "package.json"), "utf8")), { type: "module", version: "4.5.6", pmChangelog: {} });
});


test("seed differential rejects historical output drift and compares real overlays and partial writes", async (t) => {
  const { root, pmRoot, client } = await tempWorkspace(t, "presets-seed-evidence-");
  await client.create({ type: "Issue", title: "Existing source item" });
  const historical = join(root, "legacy");
  const baseline = join(root, "baseline");
  mkdirSync(historical);
  mkdirSync(baseline);
  // Linux CI checks out full history and can execute the archived writer's POSIX launcher.
  const archive = join(root, "historical.tar");
  git(packageRoot, "archive", "--format=tar", `--output=${archive}`, "117a077df250a905d8a8f9ebee39eeeb38b4a0f4",
    "--", "src", "package.json", "manifest.json", "tsconfig.json");
  const extracted = run(root, "tar", ["-xf", archive, "-C", historical]);
  assert.equal(extracted.status, 0, extracted.stderr);
  symlinkSync(join(packageRoot, "node_modules"), join(historical, "node_modules"), "junction");
  const built = run(historical, process.execPath, [join(packageRoot, "node_modules/typescript/bin/tsc")]);
  assert.equal(built.status, 0, built.stdout + built.stderr);
  for (const file of ["dist", "manifest.json", "package.json"]) {
    cpSync(join(packageRoot, file), join(baseline, file), { recursive: true });
  }
  verdict(script(root, "sdk-seed-differential.ts"), 1, /Supply a built baseline package/);
  verdict(script(root, "sdk-seed-differential.ts", [historical, pmRoot]), 1, /bug-triage dryRun=true/);
  const comparison = {
    baseline, candidate: packageRoot, snapshots: [pmRoot], presets: [{ id: "bug-triage" }, { id: "software-sprint" }],
    legacySeedModule: join(historical, "dist", "seeds.js"),
  };
  const moduleUrl = new URL("../scripts/sdk-seed-differential.ts", import.meta.url).href;
  put(root, "compare.mjs", `import { compareBuiltSeedSnapshots } from ${JSON.stringify(moduleUrl)};\nawait compareBuiltSeedSnapshots(${JSON.stringify(comparison)});\n`);
  verdict(run(root, process.execPath, ["compare.mjs"]), 0, /4 differential cases passed/);
  assert.deepEqual((await client.listAllComplete()).items.map((item) => item.title), ["Existing source item"]);
});
