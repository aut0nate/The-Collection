import { normaliseName } from "./utils";

const preferredCasing = new Map([
  ["ai", "AI"],
  ["api", "API"],
  ["cli", "CLI"],
  ["css", "CSS"],
  ["devops", "DevOps"],
  ["dns", "DNS"],
  ["github", "GitHub"],
  ["gui", "GUI"],
  ["git", "Git"],
  ["html", "HTML"],
  ["http", "HTTP"],
  ["https", "HTTPS"],
  ["ios", "iOS"],
  ["ip", "IP"],
  ["javascript", "JavaScript"],
  ["json", "JSON"],
  ["llm", "LLM"],
  ["macos", "macOS"],
  ["mcp", "MCP"],
  ["nas", "NAS"],
  ["npm", "npm"],
  ["oauth", "OAuth"],
  ["open source", "Open Source"],
  ["self hosted", "Self-Hosted"],
  ["pdf", "PDF"],
  ["rdp", "RDP"],
  ["rss", "RSS"],
  ["sdk", "SDK"],
  ["ssh", "SSH"],
  ["sso", "SSO"],
  ["ui", "UI"],
  ["url", "URL"],
  ["vpn", "VPN"],
  ["vps", "VPS"]
]);

export function toProperCase(value: string) {
  return normaliseName(value)
    .split(" ")
    .map((word) => {
      const lower = word.toLowerCase();
      const preferredWord = preferredCasing.get(lower);
      if (preferredWord) return preferredWord;

      return word
        .split("-")
        .map((part) => {
          if (!part) return part;
          const partLower = part.toLowerCase();
          const preferredPart = preferredCasing.get(partLower);
          if (preferredPart) return preferredPart;
          return `${partLower.charAt(0).toUpperCase()}${partLower.slice(1)}`;
        })
        .join("-");
    })
    .join(" ");
}

const aliases = new Map([
  ["command line", "cli"], ["command line interface", "cli"], ["command line tools", "cli"],
  ["opensource", "open source"], ["selfhosted", "self hosted"],
  ["note taking", "notes"], ["notetaking", "notes"], ["mac os", "macos"]
]);

export function tagKey(value: string) {
  const key = normaliseName(value.normalize("NFKC").replace(/[-_]+/g, " ")).toLowerCase();
  return aliases.get(key) ?? key;
}

export function tagVocabulary(existing: string[]) {
  const names = new Map<string, string>();
  for (const name of existing) {
    const key = tagKey(name);
    if (key && !names.has(key)) names.set(key, name);
  }
  return names;
}

// Reuse the exact stored spelling so a save cannot create a case-only duplicate.
export function normaliseTags(values: string[], vocabulary = new Map<string, string>()) {
  const unique = new Map<string, string>();
  for (const raw of values) {
    const name = normaliseName(raw);
    const key = tagKey(name);
    if (!key || unique.has(key)) continue;
    const label = aliases.has(name.toLowerCase().replace(/[-_]+/g, " ")) ? key : name;
    const display = preferredCasing.get(key) ?? (/[a-z][A-Z]/.test(label) ? label : toProperCase(label));
    unique.set(key, vocabulary.get(key) ?? display);
  }
  return [...unique.values()];
}

export function existingCategory(value: string, names: string[]) {
  const name = normaliseName(value);
  return names.find(item => item.toLowerCase() === name.toLowerCase()) ?? name;
}
