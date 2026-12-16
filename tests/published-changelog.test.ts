import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";

const restoredReleases = [
  ["2026.11.10", "v2026.11.10"],
  ["2026.7.27", "v2026.07.27"],
  ["2026.7.26", "v2026.07.26"],
  ["2026.7.10-1", "v2026.07.10-1"],
  ["2026.6.13", "v2026.06.13"],
] as const;

/** Read the changelog as committed at a release tag. */
function taggedChangelog(tag: string): string {
  return execFileSync("git", ["show", `refs/tags/${tag}:CHANGELOG.md`], { encoding: "utf8" });
}

/** Index published Markdown blocks in their original form, including separators. */
function releaseSections(markdown: string): Map<string, string> {
  const sections = new Map<string, string>();
  for (const section of markdown.split(/(?=^## )/mu)) {
    const version = /^## (\d{4}\.\d+\.\d+(?:-\d+)?)(?= |\n)/u.exec(section)?.[1];
    if (version) sections.set(version, section);
  }
  return sections;
}

/** Read the heading and ordered bullet lines for one published section. */
function releaseSection(sections: Map<string, string>, version: string) {
  const section = sections.get(version);
  assert.ok(section, `missing section ${version}`);
  const lines = section.split("\n");
  return { heading: lines[0], bullets: lines.filter((line) => line.startsWith("- ")) };
}

const changelog = releaseSections(readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8"));
// These sections' bullets in the tag are byte-identical to the npm artifact.
const correctionSource = releaseSections(taggedChangelog("v2026.12.12"));

for (const [version, tag] of restoredReleases) {
  test(`published changelog keeps the corrected ${version} bullets and release heading`, () => {
    const actual = releaseSection(changelog, version);
    assert.deepEqual(actual.bullets, releaseSection(correctionSource, version).bullets);
    assert.equal(actual.heading, releaseSection(releaseSections(taggedChangelog(tag)), version).heading);
  });
}


// The v2026.12.15 tag and npm package shipped the same changelog.
test("keep the other published sections and every 2026.12.15 bullet", () => {
  const restored = new Set<string>(restoredReleases.map(([version]) => version));
  const baseline = releaseSections(taggedChangelog("v2026.12.15"));
  for (const [version, section] of baseline) {
    if (!restored.has(version)) {
      assert.equal(changelog.get(version), section, version);
      continue;
    }
    const remaining = releaseSection(changelog, version).bullets;
    for (const bullet of releaseSection(baseline, version).bullets) {
      const index = remaining.indexOf(bullet);
      assert.notEqual(index, -1, `${version} lost ${bullet}`);
      remaining.splice(index, 1);
    }
  }
});
