/** Preserve historical closeouts while keeping actual publication checks strict. */
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { join, relative, resolve, sep } from "node:path";
import { test } from "node:test";
import { PmClient } from "@unbrained/pm-cli/sdk";
import type { ChangelogDocument } from "pm-changelog";
import { spawnCloseoutTool } from "./fixtures/closeout-spawn.ts";
import { createEmptyToolConfig } from "../scripts/empty-tool-config.ts";
import { copyFixturePackageJson } from "../scripts/fixture-package-json.ts";
import { stripToolEnv } from "../scripts/tool-env.ts";

test("a tagless closeout fixture regenerates after copying a manifest with published overrides", async (t) => {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), "presets override fixture ")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const source = join(root, "source-package.json");
  writeFileSync(source, JSON.stringify({
    name: "fixture-presets",
    version: "2026.12.1",
    pmChangelog: { publishedSectionOverrides: { "2026.10.30": "v2026.12.12" } },
  }));
  copyFixturePackageJson(source, join(root, "package.json"));

  const config = createEmptyToolConfig(root);
  const env = {
    ...stripToolEnv(process.env, (key) => key.startsWith("GIT_")),
    HOME: root, USERPROFILE: root, XDG_CONFIG_HOME: root,
    GIT_CONFIG_GLOBAL: config, GIT_CONFIG_NOSYSTEM: "1",
    PM_TELEMETRY_DISABLED: "1", PM_SENTRY_DISABLED: "1", DO_NOT_TRACK: "1",
  };
  for (const args of [
    ["init", "--quiet"],
    ["-c", "user.name=unbrained", "-c", "user.email=1153461+unbraind@users.noreply.github.com",
      "commit", "--allow-empty", "--quiet", "-m", "Synthetic closeout fixture"],
  ]) {
    const git = spawnCloseoutTool("git", args, { cwd: root, env, encoding: "utf8" });
    assert.equal(git.status, 0, git.error?.message ?? git.stderr);
  }
  const pmRoot = join(root, ".agents", "pm");
  const client = new PmClient({ cwd: root, pmRoot, noExtensions: true, author: "test-author" });
  await client.init();
  const { item } = await client.create({
    type: "Issue", title: "Fixture-only closeout", status: "closed", closeReason: "Fixture delivery",
    release: "2026.12.1", completedAt: "2026-12-01T12:00:00Z",
  });
  const changelogCli = createRequire(import.meta.url).resolve("pm-changelog/cli");
  const result = spawnCloseoutTool(process.execPath, [
    changelogCli, "--pm-root", ".agents/pm", "--all-release-tags", "--release-version-from-package",
    "--mode", "replace", "--output", "CHANGELOG.md",
  ], { cwd: root, env, encoding: "utf8", timeout: 30_000 });
  assert.equal(result.status, 0, result.error?.message ?? result.stdout + result.stderr);
  assert.ok(readFileSync(join(root, "CHANGELOG.md"), "utf8").includes(item.title));
});

test("untagged closeouts generate and verify history without accepting it for publication", async (t) => {
  // Git and the SDK must resolve the tagged tracker from the same physical directory.
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), "preset-closeout-history-mode-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const { scripts } = JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> };
  copyFixturePackageJson("package.json", join(root, "package.json"), "2026.12.1");
  cpSync(".gitattributes", join(root, ".gitattributes"));
  cpSync("scripts", join(root, "scripts"), { recursive: true });
  mkdirSync(join(root, "src"));
  cpSync("src/sdk-loader.ts", join(root, "src", "sdk-loader.ts"));
  // Keep the pinned packages available without giving the fixture a working pm
  // shim. Changelog must use its installed-host Node launcher on every OS.
  const modules = join(root, "node_modules");
  const bin = join(modules, ".bin");
  mkdirSync(bin, { recursive: true });
  mkdirSync(join(modules, "@unbrained"));
  for (const name of ["pm-changelog", "@unbrained/pm-cli"]) {
    symlinkSync(resolve("node_modules", name), join(modules, name), "junction");
  }
  const changelogCli = createRequire(import.meta.url).resolve("pm-changelog/cli");
  if (process.platform === "win32") {
    writeFileSync(join(bin, "pm-changelog.cmd"), `@"${process.execPath}" "${changelogCli}" %*\r\n`);
    writeFileSync(join(bin, "pm.cmd"), "@exit /b 79\r\n");
  } else {
    symlinkSync(changelogCli, join(bin, "pm-changelog"));
    writeFileSync(join(bin, "pm"), "#!/bin/sh\nexit 79\n", { mode: 0o755 });
  }
  const env = stripToolEnv(process.env, (key) => key.startsWith("GIT_"));
  const config = createEmptyToolConfig(root);
  Object.assign(env, { HOME: root, USERPROFILE: root, XDG_CONFIG_HOME: root,
    GIT_CONFIG_GLOBAL: config, GIT_CONFIG_NOSYSTEM: "1", NPM_CONFIG_USERCONFIG: config,
    NPM_CONFIG_UPDATE_NOTIFIER: "false",
    GIT_AUTHOR_NAME: "unbrained", GIT_AUTHOR_EMAIL: "1153461+unbraind@users.noreply.github.com",
    GIT_COMMITTER_NAME: "unbrained", GIT_COMMITTER_EMAIL: "1153461+unbraind@users.noreply.github.com",
    GIT_AUTHOR_DATE: "2026-11-05T23:00:00Z", GIT_COMMITTER_DATE: "2026-11-05T23:00:00Z",
    PM_TELEMETRY_DISABLED: "1", PM_SENTRY_DISABLED: "1", DO_NOT_TRACK: "1" });
  /** Run real tools only against the disposable fixture, preserving failure diagnostics. */
  function run(command: string, args: string[], status = 0) {
    const result = spawnCloseoutTool(command, args, { cwd: root, env, encoding: "utf8", timeout: 30_000 });
    assert.equal(result.status, status, `${command}: ${result.error?.message ?? ""}\n${result.stdout}${result.stderr}`);
    return result;
  }
  /** Verify both line endings and the repository's Windows checkout policy. */
  function checkWindowsCheckout(notes: string, script = "changelog:check:local") {
    const changelog = join(root, "CHANGELOG.md");
    const crlf = notes.replace(/\r?\n/g, "\r\n");
    assert.notEqual(crlf, notes, "fixture must actually contain CRLF");
    writeFileSync(changelog, crlf);
    run("npm", ["run", script]);
    assert.equal(readFileSync(changelog, "utf8"), crlf, "the check must accept and preserve CRLF");
    run("git", ["-c", "core.autocrlf=true", "add", ".gitattributes", "CHANGELOG.md"]);
    rmSync(changelog);
    run("git", ["-c", "core.autocrlf=true", "checkout-index", "--force", "--", "CHANGELOG.md"]);
    assert.equal(readFileSync(changelog, "utf8"), notes, "the repository attribute must override autocrlf and check out LF");
    run("npm", ["run", script]);
    assert.equal(readFileSync(changelog, "utf8"), notes, "successful checks must not rewrite notes");
  }
  const pmRoot = join(root, ".agents", "pm");
  const client = new PmClient({ cwd: root, pmRoot, noExtensions: true, author: "test-author" });
  await client.init();
  const historical = (await client.create({ type: "Issue", title: "Previously delivered package fix", status: "closed", closeReason: "Fixture delivery", release: "v2026.11.5", completedAt: "2026-11-05T12:00:00Z" })).item;
  const taggedHost = (await client.create({ type: "Issue", title: "Unresolved host defect marked before the tag",
    tags: "upstream:unresolved", status: "closed", closeReason: "Adapter mitigation delivered by PR #170",
    completedAt: "2026-11-05T12:00:00Z" })).item;
  const lateMarkers = ["upstream", "upstream:unresolved"] as const;
  const lateHosts = [];
  for (const tag of lateMarkers) {
    const { item } = await client.create({ type: "Issue", title: `Unresolved host defect later marked ${tag} before retry`,
      status: "closed", closeReason: "Adapter mitigation delivered by PR #170",
      completedAt: "2026-11-05T12:00:00Z" });
    lateHosts.push({ id: item.id, title: item.title, tag });
  }
  const reopenedPackage = (await client.create({ type: "Issue", title: "Valid package fix with a later recurrence",
    status: "closed", closeReason: "Fixed the package behavior",
    completedAt: "2026-11-05T12:00:00Z" })).item;
  run("git", ["init", "--quiet"]);
  // Give nested Git commands the explicit worktree identity on every platform.
  Object.assign(env, { GIT_DIR: join(root, ".git"), GIT_WORK_TREE: root });
  const workTree = run("git", ["-C", pmRoot, "rev-parse", "--show-toplevel"]).stdout.trim();
  assert.equal(relative(workTree, realpathSync(pmRoot)).split(sep).join("/"), ".agents/pm");
  run("git", ["config", "core.autocrlf", "false"]);
  run("git", ["add", "package.json", ".agents/pm/settings.json", `.agents/pm/issues/${historical.id}.toon`, `.agents/pm/history/${historical.id}.jsonl`,
    ...[taggedHost, ...lateHosts, reopenedPackage].flatMap(({ id }) => [
      `.agents/pm/issues/${id}.toon`, `.agents/pm/history/${id}.jsonl`,
    ])]);
  run("git", ["-c", "user.name=unbrained", "-c", "user.email=1153461+unbraind@users.noreply.github.com", "commit", "--quiet", "-m", "Synthetic historical fixture"]);
  // This tag exists only inside the disposable test repository.
  run("git", ["tag", "v2026.11.5"]);
  const taggedPaths = run("git", ["ls-tree", "-r", "--name-only", "v2026.11.5", "--", "."]).stdout.split(/\r?\n/);
  for (const { id } of [taggedHost, ...lateHosts, reopenedPackage]) {
    assert.ok(taggedPaths.includes(`.agents/pm/issues/${id}.toon`), `fixture must tag the actual item blob for ${id}`);
  }
  run("npm", ["run", "changelog:full", "--", "--no-pending-release"]);
  const taggedNotes = readFileSync(join(root, "CHANGELOG.md"), "utf8");
  assert.ok(taggedNotes.includes(historical.title));
  assert.ok(!taggedNotes.includes(taggedHost.title), "direct generation must exclude the adapter-only host closeout");
  await client.update(taggedHost.id, { status: "open" });
  for (const { id, tag } of lateHosts) await client.update(id, { status: "open", addTags: [tag] });
  await client.update(reopenedPackage.id, { status: "open" });
  const replayArgs = [changelogCli, "--pm-root", ".agents/pm", "--all-release-tags", "--stdout"];
  const unfiltered = run(process.execPath, replayArgs).stdout;
  const rawJson = run(process.execPath, [...replayArgs, "--format", "json"]).stdout;
  const raw = JSON.parse(rawJson) as ChangelogDocument;
  const reconstructed = raw.releases.flatMap(({ sections }) =>
    sections.filter(({ heading }) => heading === "Fixed").flatMap(({ items }) => items.map(({ id }) => id)));
  for (const { id, title } of [taggedHost, ...lateHosts, reopenedPackage]) {
    assert.ok(reconstructed.includes(id), `fixture must replay the tagged closeout for ${title}\n${rawJson}`);
  }
  run("npm", ["run", "closeout:check"]);
  let notes = readFileSync(join(root, "CHANGELOG.md"), "utf8");
  assert.ok(notes.includes(historical.title));
  for (const { id, title } of [taggedHost, ...lateHosts]) {
    assert.ok(!notes.includes(id) && !notes.includes(title), `closeout must suppress historical attribution for ${title}`);
  }
  assert.ok(notes.includes(reopenedPackage.title), "preserve an earlier package fix through a recurrence");
  assert.ok(!notes.includes("## 2026.12.1"));
  run("npm", ["run", "changelog:check:local"]);

  const changelog = join(root, "CHANGELOG.md");
  writeFileSync(changelog, unfiltered);
  run("npm", ["run", "changelog:check:local"], 1);
  assert.equal(readFileSync(changelog, "utf8"), unfiltered, "a drift check must preserve the input bytes");
  run("npm", ["run", "changelog", "--", "--no-pending-release"]);
  assert.equal(readFileSync(changelog, "utf8"), notes, "the default generator must repair the entire stale file");

  const historyArgs = ["--all-release-tags", "--no-pending-release", "--version=v2026.11.5"];
  const json = run("npm", ["run", "--silent", "release:notes", "--", ...historyArgs, `--pm-arg=--pm-path=${pmRoot}`, "--format", "json"]).stdout;
  const structured = JSON.parse(json) as ChangelogDocument;
  const publishedIds = structured.releases.flatMap(({ sections }) => sections.flatMap(({ items }) => items.map(({ id }) => id)));
  assert.ok(publishedIds.includes(reopenedPackage.id), "JSON must retain the verified package occurrence");
  for (const { id } of [taggedHost, ...lateHosts]) {
    assert.ok(!publishedIds.includes(id), `JSON must skip host closeout ${id}`);
  }
  const toon = run("npm", ["run", "--silent", "release:notes", "--", "--version=v2026.11.5", "--audit-evidence"]).stdout;
  assert.ok(toon.includes(historical.id), "single-release TOON must retain the verified package fix");
  for (const { id } of [taggedHost, ...lateHosts]) {
    assert.ok(!toon.includes(id), `TOON must skip host closeout ${id}`);
  }

  checkWindowsCheckout(notes);

  const pending = (await client.create({ type: "Issue", title: "Newly delivered package mitigation", status: "closed", closeReason: "Fixture closeout", release: "2026.12.1", completedAt: "2026-11-06T12:00:00Z" })).item;
  run("npm", ["run", "closeout:check"]);
  notes = readFileSync(join(root, "CHANGELOG.md"), "utf8");
  assert.ok(notes.includes(pending.title));
  assert.ok(!notes.includes("## 2026.12.1"));
  run("npm", ["run", "changelog:check:local"]);
  run("npm", ["run", "changelog:check"], 1);
  run("npm", ["run", "changelog:check:release"], 1);
  assert.equal(readFileSync(join(root, "CHANGELOG.md"), "utf8"), notes, "checks never rewrite the historical artifact");

  run("npm", ["run", "changelog:full"]);
  const releaseNotes = readFileSync(changelog, "utf8");
  assert.ok(releaseNotes.includes("## 2026.12.1"));
  checkWindowsCheckout(releaseNotes, "changelog:check:release");

  // Exercise standalone npm publication against the default generator's
  // version-derived output.
  run("npm", ["run", "changelog"]);
  const publishNotes = readFileSync(changelog, "utf8");
  run("npm", ["run", "changelog:check:release"]);
  assert.equal(scripts.prepublishOnly, "npm run release:check && npm run changelog:check:release");

  // A tracker-only sync can add a closeout after preparation. The sync check
  // accepts its pending-only drift without changing the existing artifact.
  const synced = (await client.create({ type: "Issue", title: "Package fix imported after release preparation",
    status: "closed", closeReason: "Fixture issue sync", release: "2026.12.1" })).item;
  const syncReceipt = run("npm", ["run", "--silent", "changelog:check", "--", "--json"]);
  assert.equal((JSON.parse(syncReceipt.stdout) as { classification: string }).classification, "pending_only");
  run("npm", ["run", "changelog:check:local"]);
  run("npm", ["run", "changelog:check:release"], 1);
  assert.equal(readFileSync(changelog, "utf8"), publishNotes, "both checks must preserve the artifact");
  assert.equal((await client.listAllComplete()).items.find(({ id }) => id === synced.id)?.status, "closed");
  run("npm", ["run", "changelog"]);
  const refreshedNotes = readFileSync(changelog, "utf8");
  assert.ok(refreshedNotes.includes(synced.title), "preparation must include the synced closeout");
  assert.equal(refreshedNotes.split("## 2026.11.5 - ")[1], publishNotes.split("## 2026.11.5 - ")[1],
    "preparation must preserve the historical section");
  run("npm", ["run", "changelog:check:release"]);
  const staleCrlf = refreshedNotes.replace(pending.title, "Incorrect entry").replace(/\r?\n/g, "\r\n");
  writeFileSync(changelog, staleCrlf);
  run("npm", ["run", "changelog:check:release"], 1);
  assert.equal(readFileSync(changelog, "utf8"), staleCrlf, "strict failure must preserve the input bytes");
});

test("the pinned reader honors a forwarded tracker path without a Git checkout", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "presets reader fixture "));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const tracker = join(root, "alternate tracker");
  const client = new PmClient({ cwd: root, pmRoot: tracker, noExtensions: true, author: "test-author" });
  await client.init();
  const { item } = await client.create({ type: "Issue", title: "Synthetic alternate tracker item", tags: "upstream" });
  const result = spawnCloseoutTool(process.execPath, [
    resolve("scripts/changelog-item-reader.ts"),
    "--pm-path=.agents/pm",
    "--pm-path=alternate tracker",
    "--output-budget", "unbounded", "--output-limit", "unbounded",
    "list", "--all", "--full", "--strict-read", "--no-truncate", "--json",
  ], {
    cwd: root, encoding: "utf8", timeout: 30_000,
    env: { ...stripToolEnv(process.env, (key) => key.startsWith("GIT_")),
      PM_PATH: join(root, "unrelated tracker"), PM_TELEMETRY_DISABLED: "1", PM_SENTRY_DISABLED: "1" },
  });
  assert.equal(result.status, 0, result.error?.message ?? result.stderr);
  const { items } = JSON.parse(result.stdout) as { items: { id: string; release?: string }[] };
  assert.deepEqual(items.map(({ id, release }) => ({ id, release })), [{ id: item.id, release: "upstream" }]);
});
