/** Reproduce bounded, read-only plan validation using the committed public tracker snapshot. */
import assert from "node:assert/strict";
import { withPublicSnapshot } from "./public-snapshot.ts";
import { performance } from "node:perf_hooks";
import { getWorkspaceContracts, type WorkspaceContracts } from "@unbrained/pm-cli/sdk";
import { createExtensionTestHarness } from "@unbrained/pm-cli/sdk/testing";
import mod from "../src/index.ts";
import { PRESET_REGISTRY, type PresetId } from "../src/registry.ts";
import { bundledPresetComposition, compilePresetPlan, summarizePresetPlan } from "../src/plan.ts";

import { isMainInvocation } from "./main-invocation.ts";

/** Validate and report backend pairs using the same planning functions as the public CLI. */
export function reportPublicPlans<Snapshot>(input: {
  presets: readonly { id: PresetId }[];
  contracts: WorkspaceContracts;
  source: string;
  items: number;
  before: Snapshot;
  fingerprint: () => Snapshot;
  log: (line: string) => void;
}) {
  const { presets, contracts, source, items, before, fingerprint, log } = input;
  const started = performance.now();
  let ready = 0, refused = 0, optional = 0, maxJsonBytes = 0, pairedSemantics = 0;
  for (const descriptor of presets) {
    const composition = bundledPresetComposition(descriptor.id, true);
    const paired = [];
    for (const backend of ["directory", "database"] as const) {
      const target = { backend, capabilities: ["settings.audit", "templates.write", "items.create"], contracts };
      const plan = compilePresetPlan(composition, target);
      assert.equal(plan.ready, true);
      ready++;
      paired.push({ ...plan, backend: "same" });
      const blocked = compilePresetPlan(composition, { ...target, capabilities: ["settings.audit", "items.create"] });
      assert.equal(blocked.ready, false);
      assert.deepEqual(blocked.refused, ["templates"]);
      refused++;
      const omitted = compilePresetPlan({ ...composition, features: [...composition.features, { id: "optional-integration", optional: true, requires: [{ kind: "command", name: "absent integration" }] }] }, target);
      assert.equal(omitted.ready, true);
      assert.deepEqual(omitted.omitted, ["optional-integration"]);
      optional++;
      for (const result of [plan, blocked, omitted]) maxJsonBytes = Math.max(maxJsonBytes, Buffer.byteLength(JSON.stringify(summarizePresetPlan(result))));
    }
    assert.deepEqual(paired[0], paired[1]);
    pairedSemantics++;
  }
  const elapsedMs = Math.round((performance.now() - started) * 100) / 100;
  const after = fingerprint();
  assert.deepEqual(after, before, "Read-only source copy must remain byte-identical, including history");
  const report = { source, items, snapshot: before,
    plans: ready + refused + optional, ready, refused, optionalOmissions: optional, pairedSemantics,
    maxJsonBytes, elapsedMs, unchanged: true, gitDirectory: false };
  log(JSON.stringify(report, null, 2));
  return report;
}

/** Extract and clean only the CLI's disposable public snapshot; imports have no setup side effects. */
export async function runPublicPlanMain(args: readonly string[]): Promise<void> {
  await withPublicSnapshot(args[0] ?? "origin/main", "plan", async ({ root, pmRoot, fingerprint, before, source, items }) => {
    const harness = await createExtensionTestHarness(mod, { name: "pm-presets", capabilities: ["commands", "schema"] });
    assert.deepEqual(harness.activation.failed, []);
    const contracts = await getWorkspaceContracts(pmRoot, { cwd: root, extensionRegistrations: harness.activation.registrations });
    reportPublicPlans({ presets: PRESET_REGISTRY, contracts, source, items, before, fingerprint, log: console.log });
  });
}

if (isMainInvocation(process.argv, import.meta.url)) await runPublicPlanMain(process.argv.slice(2));
