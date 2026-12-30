/** Audited template/settings claims and unique native seed-birth tokens. */
export type ArtifactOwnership = Record<string, true | string>;
/** Refuse tampered ownership; only the preset's recorded audit may establish it. */
export declare function verifiedArtifactOwnership(pmRoot: string, stored: Record<string, unknown>): Promise<ArtifactOwnership>;
/** Reject an unowned collision even if its bytes happen to match the desired artifact. */
export declare function requireArtifactOwnership(owned: ArtifactOwnership, artifact: string): void;
/** Initialize the baseline through the same host serializer that initializes real trackers. */
export declare function initialPresetSettings(): Promise<Record<string, unknown>>;
/** Audited ownership slot for the workspace prefix. */
export declare const PREFIX_ARTIFACT = "settings.json#/id_prefix";
/** The operator owns the prefix, including an explicit choice of the host default. */
export declare const TRACKER_PREFIX = "tracker";
/** Read the prefix choice recorded by preset application. */
export declare function presetPrefixOwner(settings: Record<string, unknown> | undefined): true | string | undefined;
/** Preserve a tracker's identity unless the operator requests a new prefix. */
export declare function effectivePresetPrefix(proposed: string, settings: Record<string, unknown> | undefined, override: string | undefined, hasItems: boolean): string;
/** Check every changed/deleted settings leaf, including raw keys removed by replacement. */
export declare function admitSettingsOwnership(before: Record<string, unknown>, after: Record<string, unknown>, owned: ArtifactOwnership, baseline?: Record<string, unknown>, keys?: readonly string[], approve?: (artifact: string) => boolean): ArtifactOwnership;
/** Missing managed documents with retained identity require the public native restore command. */
export declare function refuseReservedSeedIdentity(pmRoot: string, id: string, owned: boolean): Promise<void>;
/** Match a native birth record to the unique token reserved before this run created the item. */
export declare function seedOwnershipProven(pmRoot: string, id: string, token: true | string | undefined): Promise<boolean>;
/** Recognize native identity races while leaving unrelated write failures in their own category. */
export declare function isArtifactCollision(error: unknown): boolean;
//# sourceMappingURL=artifact-ownership.d.ts.map