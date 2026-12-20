import { platformLabels, type Platform } from "./platforms";

export type Listing = {
  id: string;
  name: string;
  description: string;
  url: string;
  toolkits?: string[];
  featured?: boolean;
  featuredPosition?: number | null;
  logoUrl: string | null;
  category: string;
  tags: string[];
  platforms: Platform[];
};

type Criteria = {
  query: string;
  category: string;
  platforms: Platform[];
  tag: string;
  similar?: Listing;
  order: string;
};

type Match = { tool: Listing; score: number; reason: string };

const ignored = new Set(
  "a an and any app apps are best between can do for find from get help how i in is it keep like looking me my need of on or please recommend software some take that the to tool tools use using want what which with you".split(" ")
);

const systems = new Map<string, Platform>([
  ["mac", "MACOS"], ["macos", "MACOS"], ["osx", "MACOS"], ["macbook", "MACOS"],
  ["windows", "WINDOWS"], ["win", "WINDOWS"], ["linux", "LINUX"],
  ["ios", "IOS"], ["iphone", "IOS"], ["ipad", "IOS"], ["android", "ANDROID"],
  ["web", "WEB"], ["browser", "WEB"]
]);

// Groups are intentionally small. Related words contribute less than literal matches.
const equivalents = [
  "cli terminal shell commandline", "note notes notebook notebooks notetaking",
  "sync syncing synchronise synchronising synchronisation synchronization synchronize",
  "video videos movie movies", "edit editor editing editors", "file files",
  "automate automation automating automated", "install package packages installer",
  "convert conversion converting converter", "photo photos image images",
  "manage management manager managing", "network networking networks",
  "private privacy", "secure security securely", "repository repositories repo repos",
  "code coding programming development dev", "launch launcher launching",
  "backup backups", "connect connection connected connections connecting", "organise organizing organize organising organisation organization",
  "task tasks todo todos", "password passwords", "write writing writer"
].map(group => group.split(" "));

const synonyms = new Map(equivalents.flatMap(group => group.map(word => [word, group] as const)));

function words(text: string) {
  return text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/\bback[ -]up\b/g, "backup")
    .replace(/\bcommand[ -]line\b/g, "cli")
    .replace(/\bnote[ -]taking\b/g, "notetaking")
    .match(/[\p{L}\p{N}]+(?:\+\+|#)?/gu) ?? [];
}

function parseQuery(query: string) {
  const tokens = [...new Set(words(query))];
  const requested = [...new Set(tokens.flatMap(word => systems.get(word) ?? []))];
  const terms = tokens.filter(word => !systems.has(word) && !ignored.has(word));
  return { requested, terms: terms.length || requested.length ? terms : tokens };
}

function matchQuery(tool: Listing, terms: string[], requested: Platform[]) {
  if (!terms.length && !requested.length) return null;
  if (requested.some(system => !tool.platforms.includes(system))) return null;
  const fields = [
    { label: tool.name, weight: 10 },
    ...tool.tags.map(label => ({ label, weight: 7 })),
    { label: tool.category, weight: 5 },
    { label: tool.description, weight: 4 }
  ].map(field => ({ ...field, tokens: words(field.label) }));
  const reasons = new Set<string>();
  let score = 0;
  let hits = 0;
  for (const term of terms) {
    let best = 0;
    let reason = "";
    for (const field of fields) {
      for (const token of field.tokens) {
        const relevance = token === term ? 1
          : synonyms.get(term)?.includes(token) ? 0.85
          : term.length >= 2 && token.startsWith(term) ? 0.65 : 0;
        const points = field.weight * relevance;
        if (points > best) {
          best = points;
          reason = field.label === tool.description ? token : field.label;
        }
      }
    }
    if (best) {
      hits++;
      score += best;
      reasons.add(reason);
    }
  }
  if (terms.length && hits < Math.ceil(terms.length / 2)) return null;
  const evidence = [...reasons].slice(0, 3);
  const labels = requested.map(system => platformLabels[system]);
  const reasonsText = [];
  if (evidence.length) {
    const prefix = hits < terms.length ? "Partial match for " : "Matches ";
    reasonsText.push(prefix + evidence.join(" · "));
  }
  if (labels.length) reasonsText.push("Available on " + labels.join(" and "));
  return { tool, score: score + hits * 12, reason: reasonsText.join(" · ") };
}

function related(tool: Listing, source: Listing): Match | null {
  if (tool.id === source.id) return null;
  const shared = tool.tags.filter(tag => source.tags.includes(tag) &&
    !/^(macos|linux|windows|ios|android|web|open source|self-hosted|cli)$/i.test(tag));
  const category = tool.category === source.category;
  if (!shared.length && !category) return null;
  const platforms = tool.platforms.filter(system => source.platforms.includes(system));
  return {
    tool,
    score: shared.length * 10 + Number(category) * 6 + platforms.length + Number(tool.featured === true) * 2,
    reason: shared.length ? "Both tagged " + shared.slice(0, 3).join(" · ") : "Also in " + tool.category
  };
}

// Input is already ordered newest first, which breaks ties in every view.
export function recommend(tools: Listing[], criteria: Criteria) {
  const { category, platforms, tag, query, similar, order } = criteria;
  const { requested, terms } = parseQuery(query);
  const results: Match[] = [];
  for (const tool of tools) {
    if (category && tool.category !== category) continue;
    if (platforms.length && !platforms.some(system => tool.platforms.includes(system))) continue;
    if (tag && !tool.tags.includes(tag)) continue;
    if (similar) {
      const match = related(tool, similar);
      if (match) results.push(match);
    } else if (query.trim()) {
      const match = matchQuery(tool, terms, requested);
      if (match) results.push(match);
    } else {
      results.push({ tool, score: 0, reason: "" });
    }
  }
  if (order === "name") results.sort((a, b) => a.tool.name.localeCompare(b.tool.name, "en-GB"));
  else if (order !== "newest") results.sort((a, b) => b.score - a.score);
  return results;
}
