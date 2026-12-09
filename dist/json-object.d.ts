/** JSON keys are own data, including names inherited by ordinary JavaScript objects. */
/** Define a mutable enumerable JSON field without invoking inherited setters. */
export declare function setJsonProperty(target: Record<string, unknown>, key: string, value: unknown): void;
/** Check for plain objects without accepting custom prototypes or arrays. */
export declare function isPlainJsonObject(value: unknown): value is Record<string, unknown>;
/** Serialize sorted keys while preserving each caller's treatment of explicitly undefined fields. */
export declare function canonicalJsonWithSortedKeys(value: unknown, omitUndefined?: boolean): string;
/** Map own enumerable JSON fields without invoking inherited setters on the output. */
export declare function mapJsonFields(value: Record<string, unknown>, project: (entry: unknown, key: string) => unknown): Record<string, unknown>;
//# sourceMappingURL=json-object.d.ts.map