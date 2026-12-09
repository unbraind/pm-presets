/** Disposable real test trackers and their native SDK clients. */
import { mkdtempSync, rmSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestContext } from "node:test";
import { PmClient, createExtensionCommandSdk } from "@unbrained/pm-cli/sdk";

/** Reserve a temporary directory, including cleanup if fixture initialization fails. */
export function tempRoot(t: TestContext, prefix: string): string {
  const root = mkdtempSync(join(tmpdir(), prefix));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

/** Initialize the real tracker with extensions disabled, unless the test installs one explicitly. */
export async function initClient(pmRoot: string, cwd?: string, prefix?: string): Promise<PmClient> {
  const client = new PmClient({ pmRoot, cwd, noExtensions: true });
  await client.init(prefix);
  return client;
}

/** Create a conventional non-git workspace with an initialized native tracker. */
export async function tempWorkspace(t: TestContext, prefix: string) {
  const root = tempRoot(t, prefix);
  const pmRoot = join(root, ".agents", "pm");
  const client = await initClient(pmRoot, root);
  return { root, pmRoot, client };
}

/** Prepare an SDK scoped to an initialized test workspace. */
export async function tempSdkWorkspace(t: TestContext, prefix: string) {
  const workspace = await tempWorkspace(t, prefix);
  return { ...workspace, sdk: createExtensionCommandSdk(workspace.pmRoot, workspace.client) };
}

/** Capture exact file bytes for comparisons independent of mtime and directory order. */
export function snapshotFiles(root: string, include = (_parent: string) => true): Record<string, string> {
  const entries = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && include(entry.parentPath));
  return Object.fromEntries(entries.map(({ parentPath, name }) => {
    const file = join(parentPath, name);
    return [file.slice(root.length), readFileSync(file, "utf8")];
  }));
}
