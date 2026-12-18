import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { spawnCloseoutTool } from "./fixtures/closeout-spawn.ts";

const restoredReleases = [
  ["2026.11.10", "v2026.11.10"],
  ["2026.7.27", "v2026.07.27"],
  ["2026.7.26", "v2026.07.26"],
  ["2026.7.10-1", "v2026.07.10-1"],
  ["2026.6.13", "v2026.06.13"],
] as const;

/** Read a changelog snapshot from a Git revision. */
function committedChangelog(revision: string): string {
  return execFileSync("git", ["show", `${revision}:CHANGELOG.md`], { encoding: "utf8" });
}

/** Index published Markdown blocks in their original form, including separators. */
function releaseSections(markdown: string): Map<string, string> {
  const sections = new Map<string, string>();
  for (const section of markdown.split(/(?=^## )/mu)) {
    const version = /^## (Unreleased|\d{4}\.\d+\.\d+(?:-\d+)?)(?= |\n)/u.exec(section)?.[1];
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
const correctionSource = releaseSections(committedChangelog("refs/tags/v2026.12.12"));

for (const [version, tag] of restoredReleases) {
  test(`published changelog keeps the corrected ${version} bullets and release heading`, () => {
    const actual = releaseSection(changelog, version);
    assert.deepEqual(actual.bullets, releaseSection(correctionSource, version).bullets);
    assert.equal(actual.heading, releaseSection(releaseSections(committedChangelog(`refs/tags/${tag}`)), version).heading);
  });
}

// 2026.8.31 (pm-70um) and 2026.7.23 (pm-jau2) are not restored: later releases publish those items with reworded
// bullets, so restoring the v2026.12.12 wording listed each item twice (pm-presets#311).
// 2026.6.3 restores pm-14it (pm-presets#303); its other v2026.12.12 bullets were republished with escaped parentheses.
const additiveReleases = [
  ["2026.5.28", 1],
  ["2026.6.3", 1],
] as const;
const additiveVersions = new Set<string>(additiveReleases.map(([version]) => version));

// The v2026.12.15 tag and npm package shipped the same changelog.
test("keep the other published sections and every 2026.12.15 bullet", () => {
  const restored = new Set([...restoredReleases.map(([version]) => version), ...additiveVersions]);
  const baseline = releaseSections(committedChangelog("refs/tags/v2026.12.15"));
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

// These commits match the npm artifacts, including in checkouts without the local tags.
const december16Publication = { tag: "v2026.12.16", commit: "7d285f7fa567b33055818a3b874f5e99bf29bfb2" };
const december17Publication = { tag: "v2026.12.17", commit: "c2210feade671c609ae1e2d22e35d473b287879c" };
const december16 = releaseSections(committedChangelog(december16Publication.commit));
const december17 = releaseSections(committedChangelog(december17Publication.commit));

/** Remove CommonMark backslash escapes, which are permitted for ASCII punctuation only. */
function withoutEscapes(bullet: string): string {
  return bullet.replace(/\\([\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e])/gu, "$1");
}

/** Return restored bullets in file order while requiring the baseline as a subsequence. */
function addedBullets(actual: string[], baseline: string[], version: string): string[] {
  let retained = 0;
  const added = actual.filter((bullet) => {
    if (bullet !== baseline[retained]) return true;
    retained += 1;
    return false;
  });
  assert.equal(retained, baseline.length, `${version} lost or reordered a published bullet`);
  return added;
}

/** Find the subsection heading immediately before an exact published bullet. */
function bulletSubsection(sections: Map<string, string>, version: string, bullet: string): string | undefined {
  const lines = sections.get(version)?.split("\n") ?? [];
  const index = lines.indexOf(bullet);
  assert.notEqual(index, -1, version);
  return lines.slice(0, index).reverse().find((line) => line.startsWith("### "));
}

for (const [version, count] of additiveReleases) {
  test(`additively restore the ${version} published bullets in source order`, () => {
    const before = releaseSection(december17, version);
    const source = releaseSection(correctionSource, version);
    // A bullet republished with different escaping is the same entry, not one to restore (pm-changelog#562).
    const published = new Set(before.bullets.map(withoutEscapes));
    const expected = source.bullets.filter((bullet) => !published.has(withoutEscapes(bullet)));
    assert.equal(expected.length, count);
    const actual = releaseSection(changelog, version);
    const added = addedBullets(actual.bullets, before.bullets, version);
    assert.deepEqual(added, expected);
    for (const bullet of added) {
      assert.equal(bulletSubsection(changelog, version, bullet), bulletSubsection(correctionSource, version, bullet));
    }
  });
}

test("keep both recent publications' headings and bullets and leave other sections intact", () => {
  for (const baseline of [december16, december17]) {
    for (const version of baseline.keys()) {
      const actual = releaseSection(changelog, version);
      const before = releaseSection(baseline, version);
      assert.equal(actual.heading, before.heading, version);
      addedBullets(actual.bullets, before.bullets, version);
    }
  }
  for (const [version, section] of december17) {
    if (!additiveVersions.has(version)) assert.equal(changelog.get(version), section, version);
  }
});

/** List every key that occurs more than once within one release section, as "version: key". */
function repeatedWithinSections(keysOf: (bullet: string) => string[]): string[] {
  const duplicates: string[] = [];
  for (const version of changelog.keys()) {
    const seen = new Set<string>();
    for (const key of releaseSection(changelog, version).bullets.flatMap(keysOf)) {
      if (seen.has(key)) duplicates.push(`${version}: ${key}`);
      seen.add(key);
    }
  }
  return duplicates;
}

test("no release section repeats a bullet after removing CommonMark punctuation escapes", () => {
  assert.deepEqual(repeatedWithinSections((bullet) => [withoutEscapes(bullet)]), []);
});

// A later release can publish an item with reworded text; restoring the old wording would list it twice (#311).
test("no release section lists the same linked item twice", () => {
  // Take the id from the tracker link target, so synced GitHub issues and custom hyphenated ids are covered too.
  const linkedItems = (bullet: string) => [...bullet.matchAll(/\/\.agents\/pm\/[a-z-]+\/([A-Za-z0-9._-]+)\.toon\)/gu)].map(([, item]) => item);
  assert.deepEqual(repeatedWithinSections(linkedItems), []);
});

test("full-history generation reproduces the published sections with the configured overrides", () => {
  for (const { tag, commit } of [december16Publication, december17Publication]) {
    const reference = spawnCloseoutTool("git", ["rev-parse", "--verify", `refs/tags/${tag}^{commit}`], { encoding: "utf8" });
    assert.equal(reference.stdout.trim(), commit, `Full-history generation requires release tag ${tag}. Run git fetch --tags origin.`);
  }
  const preview = spawnCloseoutTool("npm", [
    "run", "--silent", "changelog:full", "--", "--check-preview", "--json", "--no-verify-remote-release-tags",
  ], {
    encoding: "utf8",
    env: { ...process.env, PM_TELEMETRY_DISABLED: "1", PM_SENTRY_DISABLED: "1" },
  });
  assert.equal(preview.status, 0, preview.error?.message ?? preview.stderr);
  const { markdown } = JSON.parse(preview.stdout) as { markdown: string };
  const result = releaseSections(markdown);
  for (const version of december17.keys()) {
    assert.equal(result.get(version), changelog.get(version), version);
  }
});
