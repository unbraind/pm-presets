/** JSON keys are own data, including names inherited by ordinary JavaScript objects. */
/** Define a mutable enumerable JSON field without invoking inherited setters. */
export function setJsonProperty(target, key, value) {
    Object.defineProperty(target, key, { value, enumerable: true, configurable: true, writable: true });
}
/** Check for plain objects without accepting custom prototypes or arrays. */
export function isPlainJsonObject(value) {
    return value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
}
/** Serialize sorted keys while preserving each caller's treatment of explicitly undefined fields. */
export function canonicalJsonWithSortedKeys(value, omitUndefined = false) {
    if (Array.isArray(value))
        return `[${value.map((entry) => canonicalJsonWithSortedKeys(entry, omitUndefined)).join(",")}]`;
    if (isPlainJsonObject(value)) {
        const keys = Object.keys(value);
        const included = omitUndefined ? keys.filter((key) => value[key] !== undefined) : keys;
        return `{${included.sort().map((key) => `${JSON.stringify(key)}:${canonicalJsonWithSortedKeys(value[key], omitUndefined)}`).join(",")}}`;
    }
    return String(JSON.stringify(value));
}
/** Map own enumerable JSON fields without invoking inherited setters on the output. */
export function mapJsonFields(value, project) {
    const copy = {};
    for (const [key, entry] of Object.entries(value))
        setJsonProperty(copy, key, project(entry, key));
    return copy;
}
//# sourceMappingURL=json-object.js.map