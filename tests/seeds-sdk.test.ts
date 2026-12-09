import test from "node:test";
import { runSdkScenario } from "./support/process-fixtures.ts";

for (const scenario of ["all-presets", "corrupt-after-cache"]) {
  test(`SDK seed ${scenario} works without git or a pm executable`, (t) => {
    runSdkScenario(t, "seeds", scenario);
  });
}
