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

test("README lists the required retirement evidence and affected host sources", () => {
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

/** Read each named guard, required CLI command, and condition from the same table. */
function retirementRows(checklist: string): RegExpMatchArray[] {
  return Array.from(checklist.matchAll(/^\| `([a-z0-9-]+)` \| [^|]+ \| ([^|]*) \| ([^|]*) \|\r?$/gm));
}

/** Read the single shared rule for the entire guard inventory, independent of wrapping. */
function retirementRule(checklist: string, label: string): string {
  const prefix = `**${label}.** `;
  const rules = checklist.split(/\r?\n[ \t]*\r?\n/)
    .map((paragraph) => paragraph.trim().replace(/\s+/g, " "))
    .filter((paragraph) => paragraph.startsWith(prefix));
  assert.equal(rules.length, 1, `README must record one ${label} rule`);
  return rules[0].slice(prefix.length);
}

/** Require full peer-range coverage before any documented guard can retire. */
function assertVersionCoverage(checklist: string): void {
  assert.equal(retirementRule(checklist, "Version coverage for every guard"),
    "Require the verified repaired range to cover the entire declared host peer range before retiring any guard. " +
    "Keep the guard active if any supported host lacks the repair.",
    "retirement requires every supported host to be repaired");
}

/** Require completed CLI consumption evidence for every template guard. */
function assertCreateWitnesses(checklist: string): void {
  assert.equal(retirementRule(checklist, "Template create witness"),
    "Run real `pm create --template` on a non-Git tracker in JSON and TOON. " +
    "Verify persisted defaults for supported own options, explicit override and `--unset` precedence, and no item write on expected refusals. " +
    "Every row requires its listed CLI witness alongside its other evidence.",
    "the create witness must check persisted defaults, override and unset precedence, and expected refusals");
  for (const [, id, command] of retirementRows(checklist)) {
    const expected = id === "seed-type-synonyms" ? "`pm create`" : "`pm create --template`";
    assert.equal(command.trim(), expected, `required CLI witness for ${id}`);
  }
}

test("the documented version gate rejects retirement for only a subset of supported hosts", () => {
  const checklist = retirementChecklist();
  assertVersionCoverage(checklist);
  const scope = "the entire declared host peer range";
  const rule = "guard active if any supported host lacks the repair.";
  for (const substitution of ["the newest supported host", "only versions that include the repair"]) {
    assert.throws(() => assertVersionCoverage(checklist.replace(scope, substitution)), /every supported host/);
  }
  assert.throws(() => assertVersionCoverage(checklist.replace(rule, "guard active if every supported host lacks the repair.")),
    /every supported host/);
});

test("each guard requires its real create witness even when SDK and display evidence is present", () => {
  const checklist = retirementChecklist();
  assertCreateWitnesses(checklist);
  for (const [row, id, command] of retirementRows(checklist)) {
    const replaced = row.replace(`| ${command} |`, "| `pm templates show` |");
    assert.throws(() => assertCreateWitnesses(checklist.replace(row, replaced)),
      new RegExp(`required CLI witness for ${id}`));
  }
  assert.throws(() => assertCreateWitnesses(checklist.replace("persisted defaults", "displayed defaults")),
    /must check persisted defaults/);
  assert.throws(() => assertCreateWitnesses(checklist.replace("Every row requires", "Every row may omit")),
    /must check persisted defaults/);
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

  const conditions = retirementRows(checklist);
  for (const id of guards) {
    const condition = conditions.find(([, row]) => row === id)?.[3].trim();
    assert.ok(condition && !/^(?:pending|tbd|none|n\/a)[.!]?$/i.test(condition),
      `missing retirement condition for ${id}`);
  }
  assert.deepEqual(conditions.map(([, id]) => id).sort(), guards.sort(),
    "each condition must refer to one active guard");
});
