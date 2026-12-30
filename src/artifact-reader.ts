/** Read managed seed contents through the authoritative host SDK, never tracker parsing. */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import type { PmClient } from "@unbrained/pm-cli/sdk";
import { resolveSimulationSdk } from "./sdk-loader.ts";
import { ParameterRefusal } from "./params.ts";
import { presetPrefixOwner } from "./artifact-ownership.ts";
import type { SeedTypeDefinition } from "./desired-state.ts";
import type * as Host from "@unbrained/pm-cli/sdk";

/** Require one complete native inventory for alias planning and item location alike. */
async function readSeedSchema(pmRoot: string, client?: PmClient) {
  try {
    const sdk = createRequire(import.meta.url)(resolveSimulationSdk([import.meta.url, process.argv[1]])) as typeof Host;
    const schema = await (client ?? new sdk.PmClient({ pmRoot, noExtensions: true })).schemaList();
    const types = [...schema.builtin, ...schema.custom, ...schema.extension];
    if (types.length !== schema.counts.total) throw new Error("Incomplete active schema");
    return types;
  } catch {
    throw new ParameterRefusal("artifact_unreadable", "Cannot read the complete active seed type inventory; check the host schema before applying or diffing.");
  }
}

/** Read a native folder while allowing an absent optional directory. */
function optionalDirectory(directory: string): string[] {
  try { return readdirSync(directory); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw new ParameterRefusal("artifact_unreadable", "Cannot inspect native item folders before choosing a prefix. Check tracker access and retry.");
  }
}

/** Check native item folders and retained identities without warming the host's read cache. */
export async function presetPrefixHasItems(pmRoot: string, settings: Record<string, unknown> | undefined, client?: PmClient): Promise<boolean> {
  if (settings?.id_prefix !== "pm-" || presetPrefixOwner(settings) !== undefined) return false;
  const history = optionalDirectory(join(pmRoot, "history"));
  if (history.some((name) => name.startsWith("pm-") && name.endsWith(".jsonl"))) return true;
  const types = await readSeedSchema(pmRoot, client);
  return types.some(({ folder }) => optionalDirectory(join(pmRoot, folder))
    .some((name) => name.endsWith(".toon") || name.endsWith(".md")));
}

/** Capture complete active native names and aliases, including extension-defined types. */
export async function readSeedTypes(pmRoot: string, client?: PmClient): Promise<SeedTypeDefinition[]> {
  const types = await readSeedSchema(pmRoot, client);
  return types.map(({ name, aliases }) => ({ name, aliases }));
}

/** Read complete managed items; absent ids differ, and other read failures refuse. */
export async function readSeedArtifacts(pmRoot: string, ids: readonly string[], client?: PmClient): Promise<Record<string, Record<string, unknown>>> {
  if (ids.length === 0) return {};
  try {
    const sdk = createRequire(import.meta.url)(resolveSimulationSdk([import.meta.url, process.argv[1]])) as typeof Host;
    const settings = await sdk.readSettings(pmRoot);
    const registry = sdk.resolveItemTypeRegistry(settings);
    const types = await readSeedSchema(pmRoot, client);
    const folders = Object.fromEntries([...Object.entries(registry.type_to_folder), ...types.map(({ name, folder }) => [name, folder])]);
    const entries: Array<[string, Record<string, unknown>]> = [];
    for (const id of ids) {
      const located = await sdk.locateItem(pmRoot, id, settings.id_prefix, settings.item_format, folders);
      if (!located) continue;
      const { document } = await sdk.readLocatedItem(located, { schema: settings.schema });
      entries.push([id, { ...document.metadata, body: document.body }]);
    }
    return Object.fromEntries(entries);
  } catch {
    throw new ParameterRefusal("artifact_unreadable", `Cannot read managed artifacts completely: ${ids.map((id) => `items/${id}`).join(", ")}. Check tracker access and repair malformed documents before applying.`);
  }
}
