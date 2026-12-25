export function tie<T>(value: T): T {
  if (typeof value === "string") return value.replace(/~/g, "\u00a0") as T;
  if (Array.isArray(value)) return value.map(tie) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, tie(v)])) as T;
  return value;
}
