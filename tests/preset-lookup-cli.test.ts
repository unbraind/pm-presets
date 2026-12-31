/** Verify unknown bundled preset recovery through the installed CLI. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { installedCliWorkspace } from "./support/process-fixtures.ts";

test("unknown preset IDs suggest a runnable catalog lookup", async (t) => {
  const { run } = await installedCliWorkspace(t, "preset-lookup-cli-");
  for (const command of [
    ["apply", "missing-preset", "--param", "token=synthetic-omitted-value"],
    ["diff", "missing-preset"],
    ["--diff", "missing-preset"],
    ["show", "missing-preset"],
    ["plan", "missing-preset"],
  ]) {
    const { stderr } = run(["presets", ...command], 3);
    assert.match(stderr, /^Error: Unknown preset 'missing-preset'\./m);
    assert.match(stderr, /suggested_retry: pm presets list\s*$/m);
    assert.doesNotMatch(stderr, /synthetic-omitted-value/);
  }
  assert.match(run(["presets", "list"]).stdout, /software-sprint/);
});
