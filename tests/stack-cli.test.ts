import { installedCliWorkspace } from "./support/process-fixtures.ts";
import { snapshotFiles } from "./support/workspace.ts";
/** Installed parser, host rendering, structured exits and Git-free preview on a real tracker. */
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";


test("installed stack command uses TOON/JSON and actionable refusals without git or writes", async (t) => {
  const { root, pmRoot, run: runCli } = await installedCliWorkspace(t, "preset-stack-cli-");
  /** Invoke the stack subcommand against the installed package. */
  const run = (args: string[], status = 0) => runCli(["presets", "stack", ...args], status);
  const before = snapshotFiles(pmRoot);
  const file = join(root, "stack.json");
  writeFileSync(file, JSON.stringify({ selections: [{ preset: "indie-dev" }, { preset: "open-source", settings: false, seeds: true }] }, null, 2).replaceAll("\n", "\r\n"));
  const ready = JSON.parse(run(["--input", file, "--json"]).stdout);
  assert.equal(ready.ready, true);
  assert.deepEqual(ready.counts, { settings: 5, templates: 5, seeds: 1, unresolved: 0 });
  assert.match(run(["--input", file]).stdout, /ready: true/);
  writeFileSync(file, JSON.stringify({ selections: [{ preset: "indie-dev" }, { preset: "software-sprint" }] }));
  const pending = JSON.parse(run(["--input", file, "--json"], 2).stdout);
  assert.equal(pending.code, "conflicts");
  assert.equal(pending.counts.unresolved, 4);
  const choices = Object.fromEntries(pending.ownership.filter((entry: { conflict: boolean }) => entry.conflict).map((entry: { path: string }) => [entry.path, "software-sprint"]));
  writeFileSync(file, JSON.stringify({ selections: [{ preset: "software-sprint" }, { preset: "indie-dev" }], choices }));
  assert.equal(JSON.parse(run(["--input", file, "--json"]).stdout).ready, true);
  for (const args of [[], ["--input", "missing.json"]]) assert.match(run(args, 2).stderr, /invalid_input/);
  writeFileSync(file, "{bad json");
  assert.match(run(["--input", file], 2).stderr, /invalid_input/);
  writeFileSync(file, JSON.stringify({ selections: Array(8).fill({ preset: "indie-dev" }) }));
  assert.match(run(["--input", file], 2).stderr, /invalid_input/);
  assert.match(run(["--help"]).stdout, /--input/);
  assert.deepEqual(snapshotFiles(pmRoot), before);
});
