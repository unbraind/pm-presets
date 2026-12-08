/** Verify the installed host's template-to-create handoff on a real non-Git tracker. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test, type TestContext } from "node:test";
import { decodeToon } from "@unbrained/pm-cli/sdk/testing";
import { testTime } from "./support/depth.ts";

const formats = [["--json"], []] as const;
const defaults = {
  title: "Default title", description: "Default description", type: "Task", priority: "1",
  deadline: "2040-01-02T03:04:05.000Z", estimatedMinutes: "31", tags: "template-tag",
  comment: ["Template comment"],
};

/** Run the installed CLI without a Git executable, inherited extensions, or reporting. */
function scratchTracker(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), "preset-template-create-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const pmRoot = join(root, ".agents", "pm");
  const cli = resolve("node_modules/@unbrained/pm-cli/dist/cli.js");
  /** Invoke the actual launcher and check the process exit independently of the payload. */
  function run(args: readonly string[], status = 0) {
    const result = spawnSync(process.execPath, [cli, "--pm-path", pmRoot, ...args], {
      cwd: root, encoding: "utf8", timeout: testTime(60_000),
      env: {
        HOME: root, USERPROFILE: root, XDG_CONFIG_HOME: root, XDG_CACHE_HOME: root,
        PATH: "", PM_AUTHOR: "template-create-test", PM_TELEMETRY_DISABLED: "1", PM_SENTRY_DISABLED: "1",
      },
    });
    assert.ifError(result.error);
    assert.equal(result.status, status, result.stdout + result.stderr);
    return result;
  }
  run(["init"]);
  assert.equal(existsSync(join(root, ".git")), false);
  return { pmRoot, run };
}

/** Install the same extension entry and manifest the host discovers in a consumer. */
function installPresets(pmRoot: string) {
  const extension = join(pmRoot, "extensions", "pm-presets");
  mkdirSync(extension, { recursive: true });
  for (const file of ["package.json", "manifest.json", "dist"]) {
    cpSync(resolve(file), join(extension, file), { recursive: true });
  }
}

/** Place a synthetic user template in the native directory without exercising template save. */
function writeTemplate(pmRoot: string, name: string, options: Record<string, unknown>) {
  const dir = join(pmRoot, "templates");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${name}.json`), JSON.stringify({ name, options }));
}

/** Observe actual stored tasks and history without counting derived host caches. */
function taskState(pmRoot: string) {
  return Object.fromEntries(["tasks", "history"].flatMap((dir) => {
    const path = join(pmRoot, dir);
    return existsSync(path) ? readdirSync(path, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map(({ name }) => [join(dir, name), readFileSync(join(path, name), "utf8")]) : [];
  }));
}

/** Decode the selected format rather than matching a value in incidental CLI text. */
function decode<T>(text: string, format: readonly string[]): T {
  return (format.length ? JSON.parse(text) : decodeToon(text)) as T;
}

test("native create carries installed preset defaults, explicit options and unsets into storage", (t) => {
  const { pmRoot, run } = scratchTracker(t);
  installPresets(pmRoot);
  writeTemplate(pmRoot, "handoff", defaults);
  for (const format of formats) {
    for (const override of [false, true]) {
      const args = override ? ["--title", "Explicit title", "--priority", "0", "--comment", "Explicit comment",
        "--unset", "deadline", "--unset", "tags"] : [];
      const created = decode<{ id: string; status: string }>(
        run(["create", "--template", "handoff", ...args, ...format]).stdout, format,
      );
      assert.match(created.id, /^pm-/);
      assert.equal(created.status, "open");
      const { item } = decode<{ item: Record<string, unknown> }>(
        run(["get", created.id, "--full", ...format]).stdout, format,
      );
      assert.partialDeepStrictEqual(item, {
        id: created.id, title: override ? "Explicit title" : "Default title", type: "Task",
        description: "Default description", priority: override ? 0 : 1, estimated_minutes: 31,
      });
      assert.deepEqual((item.comments as { text: string }[]).map(({ text }) => text),
        [override ? "Explicit comment" : "Template comment"]);
      if (override) {
        // Storage contract: an unset scalar is removed and an unset list is saved empty, so the template values cannot survive.
        const saved = readFileSync(join(pmRoot, "tasks", `${created.id}.toon`), "utf8");
        assert.doesNotMatch(saved, /^deadline:/mu);
        assert.match(saved, /^tags: \[\]$/mu);
        assert.doesNotMatch(saved, /template-tag/u);
        // Read model: JSON shows the empty list, while TOON output omits empty lists.
        assert.equal(Object.hasOwn(item, "deadline"), false);
        if (format.includes("--json")) assert.deepEqual(item.tags, []);
        else assert.equal(Object.hasOwn(item, "tags"), false);
      } else {
        assert.equal(item.deadline, defaults.deadline);
        assert.deepEqual(item.tags, ["template-tag"]);
      }
    }
  }
});

test("preset projection guard refuses native create before writing when a stored own key is lost", (t) => {
  const { pmRoot, run } = scratchTracker(t);
  installPresets(pmRoot);
  writeTemplate(pmRoot, "guarded", { ...defaults, ["__proto__"]: "synthetic-own-value" });
  const before = taskState(pmRoot);
  for (const format of formats) {
    const { stdout, stderr } = run(["create", "--template", "guarded", ...format], 2);
    const detail = "The host cannot preserve this template's option names";
    assert.equal(stdout, "");
    if (format.length) {
      const refusal = JSON.parse(stderr);
      assert.equal(refusal.code, "invalid_manifest");
      assert.deepEqual(refusal.refusal, { surface: "presets", exit_code: 2 });
      assert.ok(refusal.detail.includes(detail));
    } else {
      assert.ok(stderr.includes(detail));
    }
    assert.deepEqual(taskState(pmRoot), before);
  }
});

test("native create refuses unsupported runtime handler projections before writing", (t) => {
  const { pmRoot, run } = scratchTracker(t);
  const extension = join(pmRoot, "extensions", "handoff-fixture");
  mkdirSync(extension, { recursive: true });
  writeFileSync(join(extension, "manifest.json"), JSON.stringify({
    name: "handoff-fixture", version: "0.0.0", description: "Synthetic template handoff fixture",
    entry: "./index.mjs", manifest_version: 2, trusted: true, sandbox_profile: "none", capabilities: ["commands"],
  }));
  // Real extension dispatcher. Supply the handler result directly so the stored
  // template parser can't short-circuit the host's runtime validation.
  writeFileSync(join(extension, "index.mjs"), `
    export default { activate(api) {
      api.registerCommand({
        name: "templates show", action: "templates-show", description: "Return a synthetic projection",
        run({ args: [name] }) {
          if (name === "invalid-options") return { options: [] };
          return { options: { ...${JSON.stringify(defaults)}, description: { text: "not an option value" } } };
        },
      });
    } };
  `);
  const before = taskState(pmRoot);
  const refusals = [
    ["invalid-options", 'Templates package returned invalid options for template "invalid-options".'],
    ["invalid-value", 'Templates package returned unsupported option value for "description" in template "invalid-value".'],
  ] as const;
  for (const format of formats) {
    for (const [name, detail] of refusals) {
      const { stdout, stderr } = run(["create", "--template", name, ...format], 1);
      assert.equal(stdout, "");
      if (format.length) {
        const refusal = JSON.parse(stderr);
        assert.equal(refusal.code, "command_failed");
        assert.deepEqual(refusal.refusal, { surface: "create", exit_code: 1 });
        assert.equal(refusal.detail, detail);
      } else {
        assert.ok(stderr.includes(detail));
      }
      assert.deepEqual(taskState(pmRoot), before);
    }
  }
});
