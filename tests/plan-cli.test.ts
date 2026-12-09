import { installedCliWorkspace } from "./support/process-fixtures.ts";
import { snapshotFiles } from "./support/workspace.ts";
/** Actual parser, installed-extension resolution, renderers, exits and Git-free execution. */
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { getWorkspaceContracts } from "@unbrained/pm-cli/sdk";

const snapshot = (root: string) => snapshotFiles(root, (parent) => !parent.includes("cache"));

test("installed plan commands negotiate real contracts, render TOON/JSON, and refuse before writes without git", async (t) => {
  const { root, pmRoot, run: runCli } = await installedCliWorkspace(t, "preset-plan-cli-");
  /** Invoke the plan subcommand against the installed package. */
  const run = (args: string[], status = 0) => runCli(["presets", "plan", ...args], status);
  const before = snapshot(pmRoot);
  for (const id of ["bug-triage", "indie-dev", "open-source", "software-sprint", "startup-roadmap", "kanban", "agent-workflow"]) {
    const report = JSON.parse(run([id, "--with-seeds", "--json"]).stdout);
    assert.equal(report.ready, true);
    assert.equal(report.backend, "directory");
    assert.deepEqual(report.selected, ["settings", "templates", "seeds"]);
    assert.equal(report.gapCount, 0);
  }
  assert.match(run(["kanban"]).stdout, /ready: true/);
  const composition = { id: "synthetic", features: [{ id: "settings", optional: false, requires: [{ kind: "capability", name: "settings.audit" }] },
    { id: "optional-sync", optional: true, requires: [{ kind: "command", name: "absent sync" }] }] };
  writeFileSync(join(root, "composition.json"), JSON.stringify(composition));
  const contracts = await getWorkspaceContracts(pmRoot, { cwd: root });
  writeFileSync(join(root, "target.json"), JSON.stringify({ backend: "database", capabilities: ["settings.audit"], contracts }));
  const args = ["--composition", "composition.json", "--target", "target.json"];
  const optional = JSON.parse(run([...args, "--json"]).stdout);
  assert.equal(optional.ready, true);
  assert.deepEqual(optional.omitted, ["optional-sync"]);
  assert.equal(optional.gaps[0].name, "absent sync");
  writeFileSync(join(root, "target.json"), JSON.stringify({ backend: "database", capabilities: [], contracts }));
  const refused = JSON.parse(run([...args, "--json"], 2).stdout);
  assert.equal(refused.ready, false);
  assert.equal(refused.code, "missing_capability");
  assert.equal(refused.gaps[0].feature, "settings");
  assert.match(refused.gaps[0].remedy, /settings.audit/);
  assert.match(run(args, 2).stdout, /ready: false/);
  assert.match(run(["--composition", "missing.json", "--json"], 2).stderr, /invalid_input/);
  assert.match(run(["--help"]).stdout, /--composition/);
  assert.deepEqual(snapshot(pmRoot), before, "all planning paths leave settings, items and history byte-identical");
});
