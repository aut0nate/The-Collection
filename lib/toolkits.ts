import { normaliseName } from "./utils";

export function toolkitNames(values: string[], existing: string[]) {
  const known = new Map(existing.map(name => [name.toLowerCase(), name]));
  const selected = new Set<string>();
  for (const value of values) {
    const name = normaliseName(value);
    if (!name) continue;
    const key = name.toLowerCase();
    if (!known.has(key)) known.set(key, name);
    selected.add(known.get(key)!);
  }
  return [...selected];
}
