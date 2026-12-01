/** Keep the shipped host evidence requirements in sync with the adapter guards. */
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const readme = readFileSync(new URL("README.md", root), "utf8");
const manifest = JSON.parse(readFileSync(new URL("package.json", root), "utf8")) as {
  peerDependencies: Record<string, string>;
};

/** Read the evidence checklist shipped with both npm and Bun consumers. */
function retirementChecklist(): string {
  const [, section] = readme.split(/^### Retiring host SDK compatibility guards\r?\n/m, 2);
  assert.ok(section, "README must record the host SDK retirement checklist");
  return section.split(/^#{1,3} /m, 1)[0];
}

test("retirement requires an upstream repair, supported versions and installed SDK and CLI evidence", () => {
  const checklist = retirementChecklist();
  assert.ok(checklist.includes(`\`${manifest.peerDependencies["@unbrained/pm-cli"]}\``),
    "record the host peer range currently supported by the package");
  assert.match(checklist, /host repair commit/);
  assert.match(checklist, /supported host version range/);
  assert.match(checklist, /SDK template parse, save and show/);
  assert.match(checklist, /real CLI JSON and TOON/);
  assert.match(checklist, /non-Git tracker/);
  assert.match(checklist, /expected SDK\s+error identity/);
  assert.match(checklist, /https:\/\/github\.com\/unbraind\/pm-cli\/blob\/[0-9a-f]{40}\/src\/sdk\/templates\.ts/);
  assert.match(checklist, /https:\/\/github\.com\/unbraind\/pm-cli\/blob\/[0-9a-f]{40}\/src\/core\/item\/type-synonyms\.ts/);
});

test("each marked host compatibility guard has one recorded retirement condition", () => {
  const checklist = retirementChecklist();
  const sources = new URL("src/", root);
  const guards = globSync("**/*.ts", { cwd: sources }).flatMap((file) => {
    const source = readFileSync(new URL(file.replaceAll("\\", "/"), sources), "utf8");
    return Array.from(source.matchAll(/\/\/ @host-sdk-retirement ([a-z0-9-]+)\r?$/gm), ([, id]) => id);
  });
  assert.ok(guards.length, "mark each host compatibility guard in source");
  assert.equal(new Set(guards).size, guards.length, "guard IDs must be unique");

  const conditions = Array.from(checklist.matchAll(/^\| `([a-z0-9-]+)` \| [^|]+ \| ([^|]*) \|\r?$/gm));
  for (const id of guards) {
    const condition = conditions.find(([, row]) => row === id)?.[2].trim();
    assert.ok(condition && !/^(?:pending|tbd|none|n\/a)[.!]?$/i.test(condition),
      `missing retirement condition for ${id}`);
  }
  assert.deepEqual(conditions.map(([, id]) => id).sort(), guards.sort(),
    "each condition must refer to one active guard");
});
