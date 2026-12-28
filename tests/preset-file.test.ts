/** A setup that one workspace exported is the same setup in another one. */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import type { ExportedPreset } from "../src/export.ts";
import type { PresetDiff } from "../src/diff.ts";
import { PRESET_REGISTRY } from "../src/registry.ts";
import { captureCommandLogs, presetHarness } from "./support/harness.ts";
import { snapshotFiles, tempRoot, tempWorkspace } from "./support/workspace.ts";

const harness = presetHarness();

/** Run a real command of the package in a workspace. */
async function run(pmRoot: string, command: string, args: string[], options: Record<string, unknown> = {}): Promise<unknown> {
  const { result, cause } = await (await harness()).runCommand({ command: `presets ${command}`, args, options, pmRoot }) as { result: unknown; cause?: unknown };
  if (cause) throw cause;
  return result;
}

/** A new workspace and a folder for files beside it. */
async function workspace(t: TestContext) {
  return { pmRoot: (await tempWorkspace(t, "pm-presets-file-")).pmRoot, file: join(tempRoot(t, "pm-presets-export-"), "ours.preset.json") };
}

test("every bundled preset arrives in another workspace through its export", async (t) => {
  captureCommandLogs(t);
  for (const { id } of PRESET_REGISTRY) {
    const [{ pmRoot: from, file }, { pmRoot: to }] = [await workspace(t), await workspace(t)];
    await run(from, "apply", [id]);
    await run(from, "export", ["ours"], { output: file, displayName: "Our setup" });
    assert.equal((await run(to, "diff", [], { file }) as PresetDiff).inSync, false, id);
    await run(to, "apply", [], { file });
    const { inSync, artifacts } = await run(to, "diff", [], { file, strict: true }) as PresetDiff;
    assert.deepEqual([inSync, artifacts], [true, []], id);
    assert.equal((await run(to, "diff", [id]) as PresetDiff).inSync, true, `${id}: the same as the bundled preset`);
  }
});

test("a customized setup keeps its changes, and what a preset does not own stays behind", async (t) => {
  const logs = captureCommandLogs(t);
  const [{ pmRoot: from, file }, { pmRoot: to }] = [await workspace(t), await workspace(t)];
  await run(from, "apply", ["software-sprint"], { prefix: "team-" });
  await run(from, "export", ["ours"], { output: file });
  const exported = JSON.parse(readFileSync(file, "utf8")) as ExportedPreset;
  exported.settings.author_default = "somebody";
  exported.settings.secret_references = { token: "env:TOKEN" };
  exported.templates = [...exported.templates.filter(({ name }) => name !== "epic"), { name: "review", options: { type: "Task", title: "Review" } }];
  writeFileSync(file, JSON.stringify(exported));

  const before = snapshotFiles(to);
  await run(to, "apply", [], { file, dryRun: true });
  assert.deepEqual(snapshotFiles(to), before, "a preview writes nothing");
  await run(to, "apply", [], { file });
  assert.ok(logs.some((line) => line.startsWith("Not applied, because a preset does not own them: ") && line.includes("author_default") && line.includes("secret_references")));
  assert.ok(logs.some((line) => line.includes("pm create --template review")));
  const settings = JSON.parse(readFileSync(join(to, "settings.json"), "utf8")) as Record<string, unknown>;
  assert.deepEqual([settings.id_prefix, settings.author_default === "somebody", settings.secret_references], ["team-", false, undefined]);
  assert.deepEqual(Object.keys(snapshotFiles(join(to, "templates"))).sort(), ["/bug.json", "/feature.json", "/review.json", "/task.json"]);

  const applied = snapshotFiles(join(to, "templates"));
  await run(to, "apply", [], { file });
  assert.deepEqual(snapshotFiles(join(to, "templates")), applied, "a second apply changes no template");
  // Only the time of an owned template differs: diff and apply both see no change.
  const review = join(to, "templates", "review.json");
  writeFileSync(review, readFileSync(review, "utf8").replace(/"updated_at": *"[^"]*"/, '"updated_at": "2026-02-03T00:00:00.000Z"'));
  assert.equal((await run(to, "diff", [], { file, strict: true }) as PresetDiff).inSync, true);
  await run(to, "apply", [], { file });
  assert.match(readFileSync(review, "utf8"), /2026-02-03/);
  // Without a time the stored template is damaged, and --force repairs it.
  writeFileSync(review, readFileSync(review, "utf8").replace(/"updated_at": *"[^"]*",?/, ""));
  await assert.rejects(run(to, "apply", [], { file }), { code: "stale_artifacts" });
  const created = '"created_at": "2026-01-05T00:00:00.000Z"';
  writeFileSync(review, readFileSync(review, "utf8").replace(/"created_at": *"[^"]*"/, created));
  await run(to, "apply", [], { file, force: true });
  assert.ok(readFileSync(review, "utf8").includes(created), "the time that is there stays");
  assert.equal((await run(to, "diff", [], { file, strict: true }) as PresetDiff).inSync, true);
});

test("a workspace follows its own export, also with templates and starter items of its own", async (t) => {
  captureCommandLogs(t);
  const { pmRoot, file } = await workspace(t);
  await run(pmRoot, "apply", ["indie-dev"], { withSeeds: true });
  writeFileSync(join(pmRoot, "templates", "mine.json"), JSON.stringify({ name: "mine", created_at: "2026-01-01T00:00:00.000Z", updated_at: "2026-01-02T00:00:00.000Z", options: { type: "Task", tags: ["a", "b"] } }));
  // A bundled preset of the same name can own starter items here. The file knows nothing of them.
  await run(pmRoot, "export", ["indie-dev"], { output: file });
  assert.equal((await run(pmRoot, "diff", [], { file, strict: true }) as PresetDiff).inSync, true);
  const { templates, ...rest } = JSON.parse(readFileSync(file, "utf8")) as ExportedPreset;
  writeFileSync(file, JSON.stringify({ ...rest, templates: templates.map((entry) => entry.name === "mine" ? { name: "mine", options: { type: "Issue" } } : entry) }));
  assert.deepEqual((await run(pmRoot, "diff", [], { file }) as PresetDiff).templates.changed.map((entry) => JSON.stringify(entry).includes("mine")), [true]);
});

test("a file never replaces a template that somebody wrote", async (t) => {
  captureCommandLogs(t);
  const [{ pmRoot: from, file }, { pmRoot: to }] = [await workspace(t), await workspace(t)];
  await run(from, "apply", ["indie-dev"]);
  await run(from, "export", ["ours"], { output: file });
  await run(to, "apply", ["bug-triage"]);
  writeFileSync(join(to, "templates", "task.json"), JSON.stringify({ name: "task", created_at: "2026-01-01T00:00:00.000Z", updated_at: "2026-01-01T00:00:00.000Z", options: { type: "Task", body: "Mine" } }));
  const before = snapshotFiles(to);
  await assert.rejects(run(to, "apply", [], { file, force: true }), { code: "artifact_conflict" });
  assert.deepEqual(snapshotFiles(join(to, "templates")), Object.fromEntries(Object.entries(before).filter(([name]) => name.startsWith("/templates/")).map(([name, text]) => [name.slice("/templates".length), text])));
});

test("a file that is no exported preset is refused before anything is read or written", async (t) => {
  captureCommandLogs(t);
  const { pmRoot, file } = await workspace(t);
  await run(pmRoot, "export", ["ours"], { output: file });
  const good = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>, before = snapshotFiles(pmRoot);
  const template = { name: "a", options: {} };
  for (const [content, reason] of [
    ["{", /it is no JSON/], ["[]", /no \$schema/], [JSON.stringify({ ...good, $schema: "pm-presets/exported-preset@2" }), /no \$schema/],
    ...[{ id: " " }, { displayName: 1 }, { settings: [] }, { settings: {} }, { templates: {} }, { templates: [1] }, { templates: [{ name: 1, options: {} }] }, { templates: [{ name: "a", options: [] }] }]
      .map((change): [string, RegExp] => [JSON.stringify({ ...good, ...change }), /missing or have another type/]),
    [JSON.stringify({ ...good, templates: [template, { ...template, name: "A" }] }), /same name/],
    ...[1, null, { a: 1 }, ["a", 1]].map((value): [string, RegExp] => [JSON.stringify({ ...good, templates: [{ name: "a", options: { priority: value } }] }), /neither text nor a list of texts/]), [JSON.stringify({ ...good, templates: [{ name: "../a", options: {} }] }), /Invalid template name/],
    [" ".repeat(1_048_577), /at most 1 MiB/],
  ] as Array<[string, RegExp]>) {
    writeFileSync(file, content);
    for (const command of ["apply", "diff"]) await assert.rejects(run(pmRoot, command, [], { file }), reason);
  }
  await assert.rejects(run(pmRoot, "apply", [], { file: join(file, "missing") }), /no readable file/);
  writeFileSync(file, JSON.stringify(good));
  for (const command of ["apply", "diff"]) {
    for (const [args, options] of [[["kanban"], { file }], [[], {}]] as const) await assert.rejects(run(pmRoot, command, [...args], options), /either a preset id .* or a --file/);
    await assert.rejects(run(pmRoot, command, [], { file, param: ["a=b"] }), { code: "unknown_parameter" });
    for (const args of [[], ["kanban"]]) await assert.rejects(run(pmRoot, command, args, { file: " " }), /--file needs the path/);
  }
  await assert.rejects(run(pmRoot, "apply", [], { file, withSeeds: true }), /registered preset/);
  assert.deepEqual(snapshotFiles(pmRoot), before);
});
