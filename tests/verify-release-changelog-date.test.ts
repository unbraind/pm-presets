/** Verify this repository's launcher without duplicating the pm-ops suite. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { PmClient } from "@unbrained/pm-cli/sdk";
import { main as sharedMain, verify as sharedVerify } from "pm-ops/release-changelog-date";
import { parse } from "yaml";
import { main, verify } from "../scripts/verify-release-changelog-date.ts";
import { createEmptyToolConfig } from "../scripts/empty-tool-config.ts";
import { stripToolEnv } from "../scripts/tool-env.ts";
import { spawnCloseoutTool } from "./fixtures/closeout-spawn.ts";

const root = resolve(import.meta.dirname, "..");
const today = new Date().toISOString().slice(0, 10);

test("the launcher re-exports the shared verify and main", () => {
  assert.equal(verify, sharedVerify);
  assert.equal(main, sharedMain);
});

test("the launcher passes on this checkout as-is", () => {
  const { failures } = verify(root, today);
  assert.deepEqual(failures, [], failures.join("\n"));
  const output = execFileSync(process.execPath, ["scripts/verify-release-changelog-date.ts"], { cwd: root, encoding: "utf8" });
  assert.match(output, /^ok - the flag changes the heading:/m);
});

const fixtureDay = "2026-01-03";
const preparedDay = "2026-01-04";
const caller = parse(readFileSync(join(root, ".github/workflows/release.yml"), "utf8")) as {
  jobs: { release: { with: Record<string, string> } };
};
const inputs = caller.jobs.release.with;
const changelogScript = inputs["changelog-script"] ?? "changelog:full";
const changelogCheckScript = inputs["changelog-check-script"] ?? "changelog:check";
const releaseHooks = [changelogScript, changelogCheckScript, inputs["notes-script"] ?? "release:notes"];
const dateFromVersion = /(?<!\S)--date-from-version(?!\S)/gu;
const pinnedDay = /(?<!\S)--date-fallback(?:[ \t]+|=)\d{4}-\d{2}-\d{2}(?!\S)/u;

/** Select generator hooks and pin only those still deriving their date from the version. */
function pinChangelogHooks(scripts: Readonly<Record<string, string>>, day: string): Record<string, string> {
  const pinned = Object.fromEntries(Object.entries(scripts)
    .filter(([, script]) => script.split(/[|;&]/).some((segment) =>
      /(?<![\w-])pm-changelog\s/u.test(segment) &&
      (segment.search(dateFromVersion) !== -1 || pinnedDay.test(segment))))
    .map(([name, script]) => {
      const rewritten = script.replace(dateFromVersion, "--date-fallback " + day);
      assert.match(rewritten, pinnedDay, name + " must pin an ISO day");
      assert.equal(rewritten.search(dateFromVersion), -1, name + " must not retain a version-derived date");
      return [name, rewritten];
    }));
  assert.ok(Object.keys(pinned).length > 0, "at least one changelog hook must be selected");
  return pinned;
}

/** Replay the date rewrite that Daily Release applies to the direct generator hooks. */
function prepareChangelogHooks(scripts: Readonly<Record<string, string>>): Record<string, string> {
  // Daily Release selects the caller's hooks, then replaces each date policy
  // with a literal fallback day. In this repository the operands are in the
  // hook text itself, so the same replacement can be replayed in memory.
  // https://github.com/unbraind/pm-ops/blob/v2026.12.10/.github/workflows/daily-release.yml#L61-L75
  // https://github.com/unbraind/pm-ops/blob/v2026.12.10/.github/workflows/daily-release.yml#L781-L795
  // https://github.com/unbraind/pm-ops/blob/v2026.12.10/scripts/prepare-release-changelog.ts#L17-L32
  // https://github.com/unbraind/pm-ops/blob/v2026.12.10/release-changelog-options.ts#L1990-L1992
  const dateOption = /(?<!\S)--date-(?:from-version|fallback(?:[ \t]+|=)\d{4}-\d{2}-\d{2})(?!\S)/gu;
  return Object.fromEntries(Object.entries(scripts).map(([name, script]) =>
    [name, releaseHooks.includes(name) ? script.replace(dateOption, "--date-fallback " + preparedDay) : script]));
}

test("hook selection preserves already-pinned release hooks", () => {
  const { scripts } = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { scripts: Record<string, string> };
  const prepared = prepareChangelogHooks(scripts);
  const releasePin = "--date-fallback " + preparedDay;
  const releasePinned = Object.fromEntries(Object.entries(prepared).filter(([name, script]) =>
    releaseHooks.includes(name) && script.includes(releasePin)));
  assert.deepEqual(Object.keys(releasePinned).sort(), [...releaseHooks].sort());

  const checkedIn = pinChangelogHooks(scripts, fixtureDay);
  assert.deepEqual(pinChangelogHooks(prepared, fixtureDay), { ...checkedIn, ...releasePinned },
    "prepared hooks must stay selected and keep the release day");
});

test("accepted prepared hooks render the pinned release heading", async (t) => {
  const fixture = mkdtempSync(join(tmpdir(), "pm-presets-pinned-changelog-"));
  t.after(() => rmSync(fixture, { recursive: true, force: true }));
  const { scripts } = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { scripts: Record<string, string> };
  const pinned = pinChangelogHooks(prepareChangelogHooks(scripts), fixtureDay);
  writeFileSync(join(fixture, "package.json"), JSON.stringify({ version: "2026.1.2", scripts: pinned }, null, 2));
  symlinkSync(join(root, "node_modules"), join(fixture, "node_modules"), "junction");

  // The verifier and SDK spawn their own tools, so isolate them as well as fixture setup.
  const config = createEmptyToolConfig(fixture);
  const isolated = stripToolEnv(process.env, (key) => /^(?:GIT|PM)_/i.test(key));
  Object.assign(isolated, {
    GIT_CONFIG_GLOBAL: config,
    GIT_CONFIG_NOSYSTEM: "1",
    NPM_CONFIG_USERCONFIG: config,
    PM_TELEMETRY_DISABLED: "1",
    PM_SENTRY_DISABLED: "1",
  });
  const changed = [...new Set([...Object.keys(process.env), ...Object.keys(isolated)])]
    .filter((key) => process.env[key] !== isolated[key]);
  const saved = changed.map((key) => [key, process.env[key]] as const);
  t.after(() => {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  for (const key of changed) {
    if (isolated[key] === undefined) delete process.env[key];
    else process.env[key] = isolated[key];
  }

  const pm = new PmClient({ cwd: fixture, pmRoot: join(fixture, ".agents/pm"), noExtensions: true, author: "fixture" });
  await pm.init("Pinned changelog");
  // The verifier's own generator probe requires a nonempty pending release.
  await pm.create({ type: "Chore", title: "Delivered fixture change", status: "closed", closeReason: "Fixture change delivered" });
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: fixture });
  execFileSync("git", ["add", "package.json"], { cwd: fixture });
  const { failures, notes } = verify(fixture, today);
  assert.deepEqual(failures, [], failures.join("\n"));
  // The audit reports a count, not names. This fixture has one invocation per hook.
  const expectedAudit = `ok - package.json: ${Object.keys(pinned).length} generator invocation(s),`;
  assert.ok(notes.some((note) => note.startsWith(expectedAudit)), notes.join("\n"));

  // Execute the prepared generator and checker with the package's tracker reader.
  const reader = "scripts/changelog-item-reader.ts";
  mkdirSync(join(fixture, "scripts"));
  copyFileSync(join(root, reader), join(fixture, reader));
  const rendered = spawnCloseoutTool("npm", ["run", "--silent", changelogScript], {
    cwd: fixture, env: isolated, encoding: "utf8", timeout: 30_000,
  });
  assert.equal(rendered.status, 0, rendered.error?.message ?? rendered.stderr);
  const markdown = readFileSync(join(fixture, "CHANGELOG.md"), "utf8");
  assert.equal(markdown.split(/\r?\n/u).find((line) => line.startsWith("## 2026.1.2")), "## 2026.1.2 - " + preparedDay);
  const checked = spawnCloseoutTool("npm", ["run", "--silent", changelogCheckScript], {
    cwd: fixture, env: isolated, encoding: "utf8", timeout: 30_000,
  });
  assert.equal(checked.status, 0, checked.error?.message ?? checked.stderr);
});
