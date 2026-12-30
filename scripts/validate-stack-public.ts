/** Reproduce bounded, read-only stack validation using the committed public tracker snapshot. */
import assert from "node:assert/strict";
import { withPublicSnapshot } from "./public-snapshot.ts";
import { performance } from "node:perf_hooks";
import { createExtensionCommandSdk } from "@unbrained/pm-cli/sdk";
import { PRESET_REGISTRY } from "../src/registry.ts";
import { planPresetStack, summarizePresetStack, StackRefusal, type PresetStackInput } from "../src/stack.ts";

await withPublicSnapshot(process.argv[2] ?? "origin/main", "stack", async ({ pmRoot, client, fingerprint, before, source, items }) => {
  const sdk = createExtensionCommandSdk(pmRoot, client, "public-stack-validation");
  const started = performance.now();
  let ready = 0, conflicts = 0, normalizationRefusals = 0, canonicalPairs = 0, maxJsonBytes = 0;
  /** Observe complete plans and account for typed normalization refusals. */
  async function observe(input: PresetStackInput) {
    try {
      const plan = await planPresetStack(pmRoot, sdk, input);
      maxJsonBytes = Math.max(maxJsonBytes, Buffer.byteLength(JSON.stringify(summarizePresetStack(plan))));
      if (plan.ready) ready++; else conflicts++;
      return plan;
    } catch (error) {
      assert.ok(error instanceof StackRefusal && error.code === "normalization_conflict");
      normalizationRefusals++;
      return null;
    }
  }
  for (const { id } of PRESET_REGISTRY) assert.ok((await observe({ selections: [{ preset: id, seeds: true }] }))?.ready);
  for (let left = 0; left < PRESET_REGISTRY.length; left++) {
    for (let right = left + 1; right < PRESET_REGISTRY.length; right++) {
      const a = PRESET_REGISTRY[left].id, b = PRESET_REGISTRY[right].id;
      const selections = [{ preset: a, seeds: true }, { preset: b, seeds: true }];
      const pending = await observe({ selections });
      assert.ok(pending && !pending.ready);
      // Each conflict is between these two selected presets.
      const choices = Object.fromEntries(pending.ownership.filter((entry) => entry.conflict).map((entry) => [entry.path, a]));
      const forward = await observe({ selections, choices });
      const reverse = await observe({ selections: [...selections].reverse(), choices });
      assert.deepEqual(forward, reverse);
      canonicalPairs++;
      assert.ok((await observe({ selections: [{ preset: a }, { preset: b, settings: false, templates: false, seeds: true }] }))?.ready);
    }
  }
  const elapsedMs = Math.round((performance.now() - started) * 100) / 100;
  const after = fingerprint();
  assert.deepEqual(after, before, "Read-only source copy must remain byte-identical, including history");
  console.log(JSON.stringify({ source, items, snapshot: before,
    plans: ready + conflicts + normalizationRefusals, ready, conflicts, normalizationRefusals, canonicalPairs,
    maxJsonBytes, elapsedMs, unchanged: true, gitDirectory: false }, null, 2));
});
