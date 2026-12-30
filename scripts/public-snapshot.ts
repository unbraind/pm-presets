/** Shared read-only public tracker fixture for planning validation. */
import { PmClient } from "@unbrained/pm-cli/sdk";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Open a disposable public Git snapshot, then restore permissions and remove it on every exit. */
export async function withPublicSnapshot(
  ref: string,
  kind: "plan" | "stack",
  run: (snapshot: { root: string; pmRoot: string; client: PmClient; items: number; source: string; before: { files: number; bytes: number; sha256: string }; fingerprint: () => { files: number; bytes: number; sha256: string } }) => Promise<void>,
): Promise<void> {
  const archive = spawnSync("git", ["archive", "--format=tar", ref, "--", ".agents/pm"], { maxBuffer: 32 * 1024 * 1024 });
  assert.equal(archive.status, 0, "Public tracker archive must succeed");
  const source = spawnSync("git", ["rev-parse", `${ref}^{commit}`], { encoding: "utf8" });
  assert.equal(source.status, 0, "Public tracker ref must name a commit");
  const root = mkdtempSync(join(tmpdir(), `presets-public-${kind}-`));
  const pmRoot = join(root, ".agents", "pm");

  /** Retain relative content fingerprints, never private item values. */
  function fingerprint() {
    const files = readdirSync(pmRoot, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name)).sort();
    const hash = createHash("sha256");
    let bytes = 0;
    for (const file of files) {
      const data = readFileSync(file);
      bytes += data.length;
      hash.update(file.slice(pmRoot.length)).update(data);
    }
    return { files: files.length, bytes, sha256: hash.digest("hex") };
  }

  try {
    const unpack = spawnSync("tar", ["-xf", "-", "-C", root], { input: archive.stdout });
    assert.equal(unpack.status, 0, "Public tracker extraction must succeed");
    for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
      chmodSync(join(entry.parentPath, entry.name), entry.isDirectory() ? 0o555 : 0o444);
    }
    chmodSync(root, 0o555);
    const before = fingerprint();
    const client = new PmClient({ pmRoot, cwd: root, noExtensions: true });
    const census = await client.listAllComplete();
    await run({ root, pmRoot, client, items: census.items.length, source: source.stdout.trim(), before, fingerprint });
  } finally {
    chmodSync(root, 0o755);
    for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
      if (entry.isDirectory()) chmodSync(join(entry.parentPath, entry.name), 0o755);
    }
    rmSync(root, { recursive: true, force: true });
  }
}
