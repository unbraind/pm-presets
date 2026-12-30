/**
 * Tests for the npm `prepare` hook `scripts/prepare-merge-driver.ts`.
 *
 * The hook delegates to the installed pm-ops export and is
 * exercised the way npm runs it: as the entry point of a child process whose
 * working directory is a consumer checkout. Every checkout is a fresh
 * `git init` with its own local config, so the drivers this repository's own
 * `npm ci` registered cannot mask a launcher that registers none.
 */
import assert from "node:assert/strict";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import test, { after } from "node:test";

// npm runs tests from the package root, which is also where it runs `prepare`.
const root = process.cwd();
const launcher = join(root, "scripts", "prepare-merge-driver.ts");
const hostPath = `${join(root, "node_modules", ".bin")}${delimiter}${process.env.PATH ?? ""}`;
const scratch = mkdtempSync(join(tmpdir(), "prepare-merge-driver-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

// The fixtures use POSIX stub executables and directory symlinks, like pm-ops's own launcher suite.
const posixOnly = { skip: process.platform === "win32" };

/** Custom attribute drivers require local registration; Git supplies text, binary and union internally. */
function customMergeDrivers(attributes: string): string[] {
  return [...new Set([...attributes.matchAll(/\bmerge=([\w-]+)/g)].map((match) => match[1]))]
    .filter((driver) => !["text", "binary", "union"].includes(driver)).sort();
}

/** Exact custom driver inventory required by this package's tracked attributes. */
const declaredDrivers = customMergeDrivers(readFileSync(join(root, ".gitattributes"), "utf8"));

/**
 * Create a consumer checkout: a fresh Git repository carrying this
 * repository's `.gitattributes` and tracker settings. `pmOps` selects what
 * `node_modules/pm-ops` is: absent (an omit-dev install), the pinned package,
 * a stale pm-ops whose exports predate the launcher entry, or an installed
 * entry whose package.json is missing.
 */
function checkout(name: string, pmOps: "absent" | "pinned" | "stale" | "broken-directory" | "dangling-link"): string {
  const directory = join(scratch, name);
  mkdirSync(join(directory, ".agents", "pm"), { recursive: true });
  assert.equal(spawnSync("git", ["init", "-q"], { cwd: directory }).status, 0);
  writeFileSync(join(directory, "package.json"), JSON.stringify({ name, type: "module" }));
  copyFileSync(join(root, ".gitattributes"), join(directory, ".gitattributes"));
  copyFileSync(join(root, ".agents", "pm", "settings.json"), join(directory, ".agents", "pm", "settings.json"));
  if (pmOps === "pinned") {
    mkdirSync(join(directory, "node_modules"));
    symlinkSync(join(root, "node_modules", "pm-ops"), join(directory, "node_modules", "pm-ops"), "dir");
  }
  if (pmOps === "stale") {
    mkdirSync(join(directory, "node_modules", "pm-ops"), { recursive: true });
    writeFileSync(
      join(directory, "node_modules", "pm-ops", "package.json"),
      JSON.stringify({ name: "pm-ops", type: "module", exports: { "./merge-driver": "./merge-driver.js" } }),
    );
  }
  if (pmOps === "broken-directory") {
    mkdirSync(join(directory, "node_modules", "pm-ops"), { recursive: true });
  }
  if (pmOps === "dangling-link") {
    mkdirSync(join(directory, "node_modules"));
    symlinkSync(join(directory, "missing-pm-ops"), join(directory, "node_modules", "pm-ops"), "dir");
  }
  return directory;
}

/** Put a stub `pm` that runs `body` then exits with `status` alone on a fresh PATH directory. */
function stubPm(name: string, status: number, body = ""): string {
  const bin = join(scratch, `${name}-bin`);
  mkdirSync(bin);
  writeFileSync(join(bin, "pm"), `#!/bin/sh\n${body}\nexit ${status}\n`);
  chmodSync(join(bin, "pm"), 0o755);
  return `${bin}:${hostPath}`;
}

/** Run the launcher as npm's `prepare` hook would: as the entry point, from `cwd`, with `path` as PATH. */
function prepare(cwd: string, path: string): SpawnSyncReturns<string> {
  return spawnSync(process.execPath, [launcher], { cwd, encoding: "utf8", env: { ...process.env, PATH: path } });
}

/** The merge drivers registered in a checkout's LOCAL Git config, by name. */
function registeredDrivers(cwd: string): string[] {
  const config = spawnSync("git", ["config", "--local", "--name-only", "--get-regexp", "^merge\\..*\\.driver$"], {
    cwd,
    encoding: "utf8",
  });
  // git exits 1 when no key matches, which is a genuine "none registered".
  assert.ok(config.status === 0 || config.status === 1, config.stderr);
  return config.stdout.split("\n").filter(Boolean).map((key) => key.split(".")[1]).sort();
}

test("the prepare launcher delegates to the installed export without a template file", () => {
  const directory = checkout("export-contract", "absent");
  const packageDirectory = join(directory, "node_modules", "pm-ops");
  mkdirSync(packageDirectory, { recursive: true });
  writeFileSync(join(packageDirectory, "package.json"), JSON.stringify({ name: "pm-ops", type: "module", exports: { "./merge-driver/prepare": "./installer.js" } }));
  writeFileSync(join(packageDirectory, "installer.js"), 'console.log("installed export invoked");\n');
  const result = prepare(directory, hostPath);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, "installed export invoked\n");
  assert.equal(result.stderr, "");
});

test("an inconclusive package presence probe preserves the original resolution failure", () => {
  const directory = checkout("invalid-lookup", "absent");
  writeFileSync(join(directory, "node_modules"), "malformed lookup directory");
  const result = prepare(directory, hostPath);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /MODULE_NOT_FOUND/);
  assert.doesNotMatch(result.stderr, /ENOTDIR|skipping merge-driver install/);
  assert.deepEqual(registeredDrivers(directory), []);
});

test("a full install registers every custom merge driver .gitattributes declares", posixOnly, () => {
  const directory = checkout("full", "pinned");
  assert.deepEqual(registeredDrivers(directory), []);
  const result = prepare(directory, hostPath);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(declaredDrivers.length > 0, ".gitattributes declares no pm merge drivers");
  assert.deepEqual(registeredDrivers(directory), declaredDrivers);
});

test("an omit-dev checkout without pm-ops skips with one notice and registers nothing", posixOnly, () => {
  const directory = checkout("omit-dev", "absent");
  const result = prepare(directory, hostPath);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "pm-ops is not installed (omit-dev install); skipping merge-driver install\n");
  assert.deepEqual(registeredDrivers(directory), []);
});

test("a pm-ops too old to export the launcher entry fails the install", posixOnly, () => {
  const result = prepare(checkout("stale", "stale"), hostPath);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /ERR_PACKAGE_PATH_NOT_EXPORTED/);
});

test("a broken pm-ops entry without package.json fails instead of skipping", posixOnly, () => {
  for (const kind of ["broken-directory", "dangling-link"] as const) {
    const directory = checkout(kind, kind);
    const result = prepare(directory, hostPath);
    assert.notEqual(result.status, 0, `${kind} unexpectedly passed: ${result.stderr}`);
    assert.match(result.stderr, /MODULE_NOT_FOUND/);
    assert.doesNotMatch(result.stderr, /skipping merge-driver install/);
    assert.deepEqual(registeredDrivers(directory), []);
  }
});

test("a failing pm merge install fails the install with the same status", posixOnly, () => {
  const result = prepare(checkout("failing-pm", "pinned"), stubPm("failing-pm", 7));
  assert.equal(result.status, 7, result.stderr);
});

test("an installer killed by a signal fails the install instead of reporting success", posixOnly, () => {
  // The stub's parent is the pm-ops installer process the launcher spawned.
  const result = prepare(checkout("killed", "pinned"), stubPm("killed", 0, "kill -9 $PPID"));
  assert.equal(result.status, 1, result.stderr);
});


test("native driver inventory excludes only Git builtins and retains every custom requirement", () => {
  const attributes = ["*.txt merge=text", "*.bin merge=binary", "*.log merge=union", "*.json merge=project-json", "*.toon merge=pm-item-toon", "*.again merge=project-json", "*.custom merge=textual"];
  assert.deepEqual(customMergeDrivers(attributes.join("\n")), ["pm-item-toon", "project-json", "textual"]);
});

test("native text merging works for extension assets without a registered text driver", posixOnly, () => {
  const directory = checkout("native-text", "pinned");
  const installed = prepare(directory, hostPath);
  assert.equal(installed.status, 0, installed.stderr);
  assert.deepEqual(registeredDrivers(directory), declaredDrivers);
  assert.ok(!registeredDrivers(directory).includes("text"));
  /** Run real Git operations with a synthetic identity independent of host configuration. */
  const git = (...args: string[]): string => {
    const result = spawnSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgSign=false", ...args], { cwd: directory, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  const asset = ".agents/pm/extensions/native.txt";
  assert.match(git("check-attr", "merge", "--", asset), /: merge: text/);
  mkdirSync(join(directory, ".agents/pm/extensions"), { recursive: true });
  const base = "first\n2\n3\n4\n5\n6\n7\n8\n9\nlast\n";
  writeFileSync(join(directory, asset), base);
  git("checkout", "-b", "native-base");
  git("add", ".gitattributes", asset);
  git("commit", "-m", "Synthetic native merge baseline");
  git("checkout", "-b", "native-left");
  writeFileSync(join(directory, asset), base.replace("first", "left"));
  git("commit", "-am", "Synthetic first-line change");
  git("checkout", "-b", "native-right", "native-base");
  writeFileSync(join(directory, asset), base.replace("last", "right"));
  git("commit", "-am", "Synthetic last-line change");
  git("merge", "--no-edit", "native-left");
  assert.equal(readFileSync(join(directory, asset), "utf8"), base.replace("first", "left").replace("last", "right"));
  assert.deepEqual(registeredDrivers(directory), declaredDrivers);
});
