import test from "node:test";
import { runSdkScenario } from "./support/process-fixtures.ts";

for (const scenario of ["parity", "refusal", "export-refusal", "presets"]) {
  test(`SDK template ${scenario} works without git or an enclosing repository`, (t) => {
    runSdkScenario(t, "templates", scenario);
  });
}
