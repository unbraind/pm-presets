/** Shared command activation and output capture for native SDK harness tests. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { TestContext } from "node:test";
import type { ExtensionCapability } from "@unbrained/pm-cli/sdk/authoring";
import { createExtensionTestHarness, type ExtensionTestHarness } from "@unbrained/pm-cli/sdk/testing";
import mod from "../../src/index.ts";

/** Return a lazy fixture with one activation per suite and capability list. */
export function presetHarness(capabilities: readonly ExtensionCapability[] = ["commands", "schema"]) {
  let cached: Promise<ExtensionTestHarness> | undefined;
  return () => {
    cached ??= createExtensionTestHarness(mod, { name: "pm-presets", capabilities }).then((harness) => {
      assert.deepEqual(harness.activation.failed, [], "extension activation must not fail");
      return harness;
    });
    return cached;
  };
}

/** Collect command log lines and silence warnings for output assertions. */
export function captureCommandLogs(t: TestContext): string[] {
  const logs: string[] = [];
  t.mock.method(console, "log", (...args: unknown[]) => logs.push(args.map(String).join(" ")));
  t.mock.method(console, "warn", () => {});
  return logs;
}

/** Silence ordinary command logs, optionally including stderr diagnostics. */
export function silenceCommandLogs(t: TestContext, stderr = false): void {
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "warn", () => {});
  if (stderr) t.mock.method(console, "error", () => {});
}

/** Activate using the capabilities granted by the actual package manifest. */
export function manifestPresetHarness() {
  const manifest = JSON.parse(readFileSync(new URL("../../manifest.json", import.meta.url), "utf8")) as {
    capabilities: readonly ExtensionCapability[];
  };
  return presetHarness(manifest.capabilities);
}

/** Capture only stdout log lines, leaving warning handling to the caller. */
export function collectLogLines(t: TestContext): string[] {
  const lines: string[] = [];
  t.mock.method(console, "log", (...args: unknown[]) => { lines.push(args.map(String).join(" ")); });
  return lines;
}

/** Read-only roadmap entrypoints common to CLI parameter boundary suites. */
export const roadmapReadCommands = [
  ["presets show", ["startup-roadmap"], {}], ["presets list", [], {}], ["presets", [], { list: true }],
  ["presets validate", [], {}],
] as const;
