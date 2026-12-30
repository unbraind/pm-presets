/** Recover managed ownership from the host's verified append-only settings audit. */
import type * as Host from "@unbrained/pm-cli/sdk";
import type { ArtifactOwnership } from "./artifact-ownership.ts";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { resolveSimulationSdk } from "./sdk-loader.ts";
import { ownArtifact, presetArtifactRecord, type PresetArtifactRecord } from "./desired-state.ts";

/** Verified last application ownership, or named uncertainty without exposing audit values. */
export interface PresetApplicationHistory {
  records: Record<string, PresetArtifactRecord | null>;
  errors: string[];
}

const verified = new Map<string, { digest: string; value: PresetApplicationHistory }>();

/** Verify leading restore markers before replaying the first materialized document. */
function workspaceReplayEntries(sdk: typeof Host, entries: Awaited<ReturnType<typeof Host.readHistorySnapshot>>["entries"]) {
  const first = entries.findIndex((entry) => entry.op !== "workspace_snapshot_restore" || entry.patch?.length !== 0);
  if (first === 0 || entries.length === 0) return entries;
  if (!sdk.verifyHistoryEntries(entries).ok) throw new Error("Unverified workspace snapshot history");
  return first === -1 ? [] : entries.slice(first);
}

/** Read/replay through public SDK contracts; no history, usage or cache mutation. */
export async function readPresetApplicationHistory(pmRoot: string): Promise<PresetApplicationHistory> {
  const file = join(pmRoot, "history", "_workspace.jsonl");
  if (!existsSync(file)) return { records: {}, errors: [] };
  try {
    const sdk = createRequire(import.meta.url)(resolveSimulationSdk([import.meta.url, process.argv[1]])) as typeof Host;
    const { entries: history, raw } = await sdk.readHistorySnapshot(file, "_workspace");
    const digest = createHash("sha256").update(raw!).digest("hex");
    const cached = verified.get(pmRoot);
    if (cached?.digest === digest) return structuredClone(cached.value);
    const entries = workspaceReplayEntries(sdk, history);
    const latest = entries.length > 0 ? sdk.replayHistoryToTarget(entries, entries.length - 1) : undefined;
    const records = new Map<string, PresetArtifactRecord | null>();
    for (let index = entries.length - 1; index >= 0; index--) {
      const match = /^extension:(?:[^:]+:)*settings:(?:[^:]+:)*pm-presets-([a-z][a-z0-9-]*)-[a-f0-9-]{36}$/.exec(entries[index].op);
      if (!match || records.has(match[1])) continue;
      const replayed = index === entries.length - 1 ? latest! : sdk.replayHistoryToTarget(entries, index);
      const documents = ownArtifact(replayed.metadata, "documents") as Record<string, unknown> | undefined;
      const settings = ownArtifact(documents, "settings.json") as Record<string, unknown> | undefined;
      records.set(match[1], structuredClone(presetArtifactRecord(settings, match[1]) ?? null));
    }
    const value = { records: Object.fromEntries(records), errors: [] };
    verified.delete(pmRoot);
    if (verified.size >= 16) verified.delete(verified.keys().next().value!);
    verified.set(pmRoot, { digest, value });
    return structuredClone(value);
  } catch { return { records: {}, errors: ["history/_workspace.jsonl"] }; }
}

/** Verify cumulative template/settings ownership against a recorded preset settings mutation. */
export async function readPresetOwnership(pmRoot: string): Promise<ArtifactOwnership> {
  const file = join(pmRoot, "history", "_workspace.jsonl");
  if (!existsSync(file)) return {};
  const sdk = createRequire(import.meta.url)(resolveSimulationSdk([import.meta.url, process.argv[1]])) as typeof Host;
  const { entries: history } = await sdk.readHistorySnapshot(file, "_workspace");
  const entries = workspaceReplayEntries(sdk, history);
  for (let index = entries.length - 1; index >= 0; index--) {
    if (!/^extension:(?:[^:]+:)*settings:(?:[^:]+:)*pm-presets-[a-z][a-z0-9-]*-[a-f0-9-]{36}$/.test(entries[index].op)) continue;
    const replayed = sdk.replayHistoryToTarget(entries, index);
    const documents = ownArtifact(replayed.metadata, "documents") as Record<string, unknown>;
    const settings = ownArtifact(documents, "settings.json") as Record<string, unknown>;
    return (ownArtifact(settings, "preset_ownership") ?? {}) as ArtifactOwnership;
  }
  return {};
}
