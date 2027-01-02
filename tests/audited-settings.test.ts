import { tempRoot, tempSdkWorkspace } from "./support/workspace.ts";
/** Real workspace regressions for audited preset settings and read-only previews. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { test, type TestContext } from "node:test";
import { createExtensionCommandSdk, PmClient } from "@unbrained/pm-cli/sdk";
import { applyPreset, storedTemplate } from "../src/presets/shared.ts";
import { PRESET_REGISTRY } from "../src/registry.ts";
import { requirePresetDefinition } from "../src/catalog.ts";

/** Initialize through the CLI with an explicit root that wins over test-runner routing. */
function initializeWithCli(root: string): string {
  const cli = resolve("node_modules/@unbrained/pm-cli/dist/cli.js");
  const result = spawnSync(process.execPath, [cli, "--path", join(root, ".agents", "pm"), "--no-extensions", "init", "--yes"], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return cli;
}

/** Read the complete history bytes in the original enumeration order. */
function readHistory(pmRoot: string) {
  const history = join(pmRoot, "history");
  return readdirSync(history).map((file) => [file, readFileSync(join(history, file), "utf8")]);
}

/** Install owned strict settings and capture independent pre-preview evidence. */
async function strictPreviewBaseline(t: TestContext, pmRoot: string, sdk: ReturnType<typeof createExtensionCommandSdk>) {
  await applyPreset({ command: "baseline", args: [], options: {}, global: {}, pm_root: pmRoot, sdk }, {
    label: "Owned baseline", settings: { id_prefix: "pm-", governance: { preset: "custom", ownership_enforcement: "strict", metadata_profile: "strict" } }, templates: {}, nextSteps: [],
  });
  const before = readFileSync(join(pmRoot, "settings.json"), "utf8");
  const historyBefore = readFileSync(join(pmRoot, "history", "_workspace.jsonl"), "utf8");
  const output: string[] = [];
  t.mock.method(console, "log", (...args: unknown[]) => { output.push(args.map(String).join(" ")); });
  return { before, historyBefore, output };
}

test("all seven presets preserve audited settings history through merge, replace and preview", async (t) => {
  const root = tempRoot(t, "pm-presets-audited-");
  const pmRoot = join(root, ".agents", "pm");
  const cli = initializeWithCli(root);
  const baseline = spawnSync(process.execPath, [cli, "--path", join(root, ".agents", "pm"), "--no-extensions", "create", "task", "Synthetic audit baseline", "--create-mode", "progressive"], { cwd: root, encoding: "utf8" });
  assert.equal(baseline.status, 0, baseline.stderr);
  const client = new PmClient({ pmRoot, noExtensions: true });
  const sdk = createExtensionCommandSdk(pmRoot, client, "preset-history-test", "presets apply");
  for (const preset of PRESET_REGISTRY) {
    const input = { label: preset.displayName, settings: requirePresetDefinition(preset.id).settings, templates: {}, nextSteps: [] };
    const context = { command: "presets apply", args: [preset.id], options: { usePresetSettings: true }, global: { quiet: true }, pm_root: pmRoot, sdk };
    const before = readFileSync(join(pmRoot, "settings.json"), "utf8");
    const historyBefore = readHistory(pmRoot);
    await applyPreset({ ...context, options: { dryRun: true, replace: true } }, input);
    assert.equal(readFileSync(join(pmRoot, "settings.json"), "utf8"), before);
    assert.deepEqual(readHistory(pmRoot), historyBefore);
    await applyPreset(context, input);
    assert.equal(JSON.parse(readFileSync(join(pmRoot, "settings.json"), "utf8")).id_prefix, JSON.parse(before).id_prefix);
    for (const replace of [false, true]) {
      const localPrefix = `baseline-${preset.id}-${replace}-`;
      await sdk.mutateWorkspaceSettings({ operationId: `audit-baseline-${preset.id}-${replace}`, mutate: (current) => ({ ...current, id_prefix: localPrefix }) });
      const workspaceHistory = join(pmRoot, "history", "_workspace.jsonl");
      const historyStart = existsSync(workspaceHistory) ? readFileSync(workspaceHistory, "utf8") : "";
      await applyPreset({ ...context, options: { ...context.options, replace, prefix: preset.idPrefix } }, input);
      const history = readFileSync(workspaceHistory, "utf8");
      assert.ok(history.startsWith(historyStart));
      const delta = history.slice(historyStart.length);
      assert.match(delta, /pm-presets-/);
      assert.match(delta, /preset-history-test/);
      const applied = JSON.parse(readFileSync(join(pmRoot, "settings.json"), "utf8")) as { id_prefix: string; governance: { preset: string } };
      assert.equal(applied.id_prefix, preset.idPrefix, `${preset.id} replace=${replace} commits its prefix`);
      assert.equal(applied.governance.preset, preset.governance, `${preset.id} replace=${replace} commits its governance`);
      const health = spawnSync(process.execPath, [cli, "--path", join(root, ".agents", "pm"), "--no-extensions", "health", "--strict-exit", "--json"], { cwd: root, encoding: "utf8" });
      assert.equal(health.status, 0, `${preset.id} replace=${replace}: ${health.stdout}\n${health.stderr}`);
    }
  }
  const preset = requirePresetDefinition("indie-dev");
  const concurrent = { ...sdk, mutateWorkspaceSettings: async (request: Parameters<typeof sdk.mutateWorkspaceSettings>[0]) => {
    await sdk.mutateWorkspaceSettings({ operationId: "concurrent-other-setting", mutate: (current) => ({ ...current, author_default: "concurrent-test" }) });
    return sdk.mutateWorkspaceSettings(request);
  } };
  await applyPreset({ command: "presets apply", args: [], options: { usePresetSettings: true }, global: {}, pm_root: pmRoot, sdk: concurrent },
    { label: "Indie", settings: preset.settings, templates: {}, nextSteps: [] });
  assert.equal(JSON.parse(readFileSync(join(pmRoot, "settings.json"), "utf8")).author_default, "concurrent-test");
});

test("the audited apply rechecks a changed prefix or kept setting before writing", async (t) => {
  for (const change of ["prefix", "validation"]) {
    const { pmRoot, sdk } = await tempSdkWorkspace(t, "preset-audited-replan-");
    const concurrent = { ...sdk, mutateWorkspaceSettings: async (request: Parameters<typeof sdk.mutateWorkspaceSettings>[0]) => {
      await sdk.mutateWorkspaceSettings({
        operationId: "concurrent-controlled-setting",
        mutate: (current) => change === "prefix"
          ? { ...current, id_prefix: "local-" }
          : { ...current, validation: { ...current.validation, sprint_release_format: "strict_error" } },
      });
      return sdk.mutateWorkspaceSettings(request);
    } };
    const definition = requirePresetDefinition("software-sprint");
    await assert.rejects(() => applyPreset({ command: "presets apply", args: ["software-sprint"], options: { keepSettings: true }, global: {}, pm_root: pmRoot, sdk: concurrent },
      { label: "Sprint", settings: definition.settings, templates: definition.templateDocuments!, nextSteps: [] }),
    /Settings used by the preset changed while planning/);
    const settings = JSON.parse(readFileSync(join(pmRoot, "settings.json"), "utf8"));
    assert.deepEqual([settings.id_prefix, settings.validation.sprint_release_format],
      change === "prefix" ? ["local-", "warn"] : ["pm-", "strict_error"]);
    assert.equal(existsSync(join(pmRoot, "templates")), false);
  }
});

test("a missing host settings capability refuses application before any write", async (t) => {
  const root = tempRoot(t, "pm-presets-old-host-");
  initializeWithCli(root);
  const pmRoot = join(root, ".agents", "pm");
  const before = readFileSync(join(pmRoot, "settings.json"), "utf8");
  await assert.rejects(async () => applyPreset({ command: "presets apply", args: [], options: {}, global: {}, pm_root: pmRoot }, {
    label: "Indie", settings: { id_prefix: "indie-" }, templates: {}, nextSteps: [],
  }), /2026\.11\.23.*audited settings/i);
  assert.equal(readFileSync(join(pmRoot, "settings.json"), "utf8"), before);
});

/** Reject malformed template plans and invalid tracker state before creating templates. */
test("invalid templates and refused audited mutations leave settings and templates unchanged", async (t) => {
  const { pmRoot, sdk } = await tempSdkWorkspace(t, "pm-presets-refusal-");
  const context = { command: "presets apply", args: [], options: {}, global: {}, pm_root: pmRoot, sdk };
  const before = readFileSync(join(pmRoot, "settings.json"), "utf8");
  const historyBefore = readHistory(pmRoot);
  await assert.rejects(() => applyPreset(context, { label: "Invalid", settings: { id_prefix: "x-" }, templates: { "wrong.json": storedTemplate("idea", { type: "Task" }) }, nextSteps: [] }), /Template map key/);
  assert.equal(readFileSync(join(pmRoot, "settings.json"), "utf8"), before);
  assert.deepEqual(readHistory(pmRoot), historyBefore);
  writeFileSync(join(pmRoot, "settings.json"), "{}\n");
  await assert.rejects(() => applyPreset(context, { label: "Invalid", settings: { id_prefix: "x-" }, templates: { "idea.json": storedTemplate("idea", { type: "Task" }) }, nextSteps: [] }), /Audited preset settings failed/);
  assert.equal(readFileSync(join(pmRoot, "settings.json"), "utf8"), "{}\n");
  assert.deepEqual(readHistory(pmRoot), historyBefore);
  assert.throws(() => readdirSync(join(pmRoot, "templates")), /ENOENT/);
});

test("a named-preset preview labels its patch and omits inherited custom policy values", async (t) => {
  const { pmRoot, sdk } = await tempSdkWorkspace(t, "pm-presets-policy-preview-");
  const { before, historyBefore, output } = await strictPreviewBaseline(t, pmRoot, sdk);
  const context = { command: "presets apply", args: [], options: { dryRun: true }, global: {}, pm_root: pmRoot, sdk };
  const input = { label: "Indie", settings: requirePresetDefinition("indie-dev").settings, templates: {}, nextSteps: [] };
  await assert.rejects(() => applyPreset(context, input), { code: "artifact_conflict" });
  await applyPreset({ ...context, options: { ...context.options, force: true } }, input);
  assert.ok(output.some((line) => line.includes("Preset patch") && line.includes("host")));
  const patch = JSON.parse(output.find((line) => line.startsWith("{"))!) as { governance: { preset: string; ownership_enforcement?: string; metadata_profile?: string } };
  assert.equal(patch.governance.preset, "minimal");
  assert.equal(patch.governance.ownership_enforcement, undefined);
  assert.equal(patch.governance.metadata_profile, undefined);
  assert.equal(readFileSync(join(pmRoot, "settings.json"), "utf8"), before);
  assert.equal(readFileSync(join(pmRoot, "history", "_workspace.jsonl"), "utf8"), historyBefore);
});

test("replace preview names omitted owned trees and keys without exposing their old values", async (t) => {
  const { pmRoot, sdk } = await tempSdkWorkspace(t, "pm-presets-replace-preview-");
  const { before, historyBefore, output } = await strictPreviewBaseline(t, pmRoot, sdk);
  await applyPreset({ command: "presets apply", args: [], options: { dryRun: true, replace: true }, global: {}, pm_root: pmRoot, sdk }, {
    label: "Open source", settings: requirePresetDefinition("open-source").settings, templates: {}, nextSteps: [],
  });
  const resetLine = output.find((line) => line.startsWith("Replacement resets existing paths"));
  assert.ok(resetLine);
  const resets = JSON.parse(resetLine.slice(resetLine.indexOf("["))) as string[];
  assert.ok(resets.includes("testing"));
  assert.ok(resets.includes("governance.ownership_enforcement"));
  assert.ok(resets.includes("validation.metadata_profile"));
  assert.ok(!resets.includes("governance.preset"));
  assert.ok(!resets.includes("validation.sprint_release_format"));
  assert.deepEqual(resets, [...resets].sort());
  assert.equal(readFileSync(join(pmRoot, "settings.json"), "utf8"), before);
  assert.equal(readFileSync(join(pmRoot, "history", "_workspace.jsonl"), "utf8"), historyBefore);
});

/** A replacement may omit owned trees that a later preview wants to populate. */
test("replacement preview uses host defaults for an owned tree omitted by the preset", async (t) => {
  const { pmRoot, sdk } = await tempSdkWorkspace(t, "pm-presets-missing-tree-");
  const context = { command: "presets apply", args: [], options: {}, global: { quiet: true }, pm_root: pmRoot, sdk };
  await applyPreset({ ...context, options: { replace: true } }, {
    label: "Open source", settings: requirePresetDefinition("open-source").settings, templates: {}, nextSteps: [],
  });
  const settingsPath = join(pmRoot, "settings.json");
  const before = readFileSync(settingsPath, "utf8");
  const stored = JSON.parse(before) as { testing: { record_results_to_items: boolean; allow_untrusted_linked_tests: boolean } };
  assert.deepEqual(stored.testing, { record_results_to_items: false, allow_untrusted_linked_tests: false }, "the host materializes the omitted tree before subsequent previews");
  const historyBefore = readFileSync(join(pmRoot, "history", "_workspace.jsonl"), "utf8");
  await applyPreset({ ...context, options: { dryRun: true, replace: true } }, {
    label: "Indie", settings: requirePresetDefinition("indie-dev").settings, templates: {}, nextSteps: [],
  });
  assert.equal(readFileSync(settingsPath, "utf8"), before);
  assert.equal(readFileSync(join(pmRoot, "history", "_workspace.jsonl"), "utf8"), historyBefore);
});

/** An edit by hand must lead to the way back, not to the command help. */
test("a refused write after an edit by hand names the way back", async (t) => {
  const { pmRoot, client, sdk } = await tempSdkWorkspace(t, "pm-presets-hand-edit-");
  const file = join(pmRoot, "settings.json");
  await client.create({ title: "Write a first history", type: "Task" });
  const context = { command: "presets apply", args: [], options: {}, global: {}, pm_root: pmRoot, sdk };
  const { id_prefix } = JSON.parse(readFileSync(file, "utf8")) as { id_prefix: string };
  const preset = { label: "Edited", settings: { id_prefix, governance: { create_default_type: "Task" } }, templates: {}, nextSteps: [] };
  await applyPreset(context, preset);
  const old = readFileSync(file, "utf8");
  writeFileSync(file, JSON.stringify({ ...JSON.parse(old), author_default: "somebody" }, null, 2) + "\n");
  await assert.rejects(() => applyPreset(context, { ...preset, settings: { id_prefix, testing: { record_results_to_items: true } } }), (error: Error & { remedy?: string }) => {
    assert.match(error.message, /outside the audited mutation path/);
    assert.match(error.remedy ?? "", /Put its old content back.*pm config set/);
    return true;
  });
  writeFileSync(file, old);
  await applyPreset(context, preset);
});

/** A provider callback refusal must stay actionable without mutating audited state. */
test("audited settings report foreign provider failures before templates or seeds", async (t) => {
  const { pmRoot, client, sdk } = await tempSdkWorkspace(t, "pm-presets-provider-refusal-");
  const before = readFileSync(join(pmRoot, "settings.json"), "utf8");
  await assert.rejects(() => applyPreset({ command: "presets apply", args: [], options: {}, global: {}, pm_root: pmRoot, sdk }, {
    label: "Refused", settings: { id_prefix: "refused-", governance: { get preset(): "minimal" { throw "foreign settings refusal"; } } },
    templates: { "idea.json": storedTemplate("idea", { type: "Task" }) }, nextSteps: [],
  }), /Audited preset settings failed: foreign settings refusal/);
  assert.equal(readFileSync(join(pmRoot, "settings.json"), "utf8"), before);
  assert.equal(existsSync(join(pmRoot, "templates")), false);
  assert.equal((await client.listAllComplete()).items.length, 0);
});
