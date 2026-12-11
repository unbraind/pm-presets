/** Run the shared changelog date verifier against the pm-presets checkout. */
import { resolve } from "node:path";
import { main, verify } from "pm-ops/release-changelog-date";

import { isMainInvocation } from "./main-invocation.ts";

export { main, verify };

if (isMainInvocation(process.argv, import.meta.url)) {
  main(resolve(import.meta.dirname, ".."), new Date().toISOString().slice(0, 10));
}
