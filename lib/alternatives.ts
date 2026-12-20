import type { Listing } from "./recommendations";

// Use the same vocabulary for owner-reviewed AI tags and local matching.
// The description patterns recognise existing entries without re-tagging them.
type Purpose = { tag: string; aliases?: string[]; description?: RegExp; exclude?: RegExp };

const purposes: Purpose[] = [
  { tag: "Email Client", aliases: ["Mail Client"], description: /(?:read|manage|send).{0,18}\b(?:email|inboxes)\b/i },
  { tag: "Task Management", aliases: ["To-do List", "Task Manager", "Todo List"] },
  { tag: "Calendar", aliases: ["Calendar App"] },
  { tag: "Note Taking", aliases: ["Notes", "Notebooks"], description: /\b(?:write|organise|take|capture)\b.{0,25}\bnotes\b|personal knowledge base/i, exclude: /\b(?:meeting|transcri|study notes)/i },
  { tag: "Meeting Transcription", description: /meeting.{0,20}transcri|transcri.{0,20}meeting/i },
  { tag: "Bookmark Management", aliases: ["Bookmarks"], description: /save (?:web )?links\b/i },
  { tag: "Password Management", aliases: ["Passwords", "Password Manager"], description: /password.{0,45}vault/i },
  { tag: "Terminal Emulator", aliases: ["Terminal Emulation"], description: /(?:run|split|open) terminal sessions|terminal emulator|powershell.{0,60}split panes/i },
  { tag: "Package Management", aliases: ["Package Manager"] },
  { tag: "Text Editing", aliases: ["Text Editor", "Code Editor"] },
  { tag: "AI Coding", aliases: ["Coding Agent"], description: /coding agent|coding assistant/i },
  { tag: "AI Chat", aliases: ["Chatbot"], description: /draft text.{0,75}(?:assistant|code)|assistant.{0,30}draft text/i },
  { tag: "Local Language Models", aliases: ["Local LLM"], description: /run (?:large )?(?:language models|LLMs) locally/i },
  { tag: "Container Management", description: /manage (?:linux |docker )?containers|deploy docker compose stacks/i },
  { tag: "Container Runtime", description: /(?:package|run) applications.{0,50}containers/i },
  { tag: "Kubernetes Management", aliases: ["Cluster Management"], description: /kubernetes (?:workloads|clusters)/i },
  { tag: "Reverse Proxy", aliases: ["Reverse Proxies"] },
  { tag: "Server Monitoring", aliases: ["System Monitoring"], description: /monitor (?:server resources|processes, CPU)|track CPU.{0,70}server/i },
  { tag: "Uptime Monitoring", aliases: ["Uptime"] },
  { tag: "Disk Usage", aliases: ["Disk Space Analysis"] },
  { tag: "VPN", aliases: ["VPN Client"] },
  { tag: "Backup", aliases: ["Backups"], description: /\bback up (?:files|computers|folders|devices)/i },
  { tag: "File Sync", aliases: ["File Synchronisation", "File Synchronization"], description: /\bsync files\b/i, exclude: /sync your bookmarks/i },
  { tag: "File Transfer", description: /\b(?:send|transfer) files\b/i },
  { tag: "RSS Reader", aliases: ["Feed Reader"], description: /\bRSS reader\b/i },
  { tag: "Video Editing", aliases: ["Video Editor"], description: /edit (?:a |your )?videos?|video editing/i },
  { tag: "Media Conversion", aliases: ["Video Converter"], description: /convert(?:ing)? (?:video|media)/i },
  { tag: "Image Compression", description: /compress.{0,30}images/i },
  { tag: "Screenshot Capture", aliases: ["Screenshots"] },
  { tag: "Workflow Automation", aliases: ["Workflows"] }
];

export const purposeTags = purposes.map(purpose => purpose.tag);
const recognised = new Set(purposes.flatMap(purpose =>
  [purpose.tag, ...(purpose.aliases ?? [])].map(label => label.toLowerCase())
));

function tasks(tool: Listing) {
  const tags = new Set(tool.tags.map(tag => tag.trim().toLowerCase()));
  const result = new Set<string>();
  for (const purpose of purposes) {
    if (purpose.exclude?.test(tool.description)) continue;
    if (tags.has(purpose.tag.toLowerCase()) || purpose.aliases?.some(alias => tags.has(alias.toLowerCase())) ||
        purpose.description?.test(tool.description)) result.add(purpose.tag);
  }
  if (tags.has("local ai") && tags.has("llm")) result.add("Local Language Models");
  if (tags.has("terminal") && !tags.has("cli") && !/\b(?:prompt|history|theme|plugin)\b/i.test(tool.description)) {
    result.add("Terminal Emulator");
  }
  if (tags.has("ai assistant") && tags.has("writing")) result.add("AI Chat");

  // Allow specific new task labels without treating generic technologies as jobs.
  for (const tag of tags) {
    if (recognised.has(tag)) continue;
    if (/^.+ (?:editor|reader|client|manager|emulator|editing|tracking|management|monitoring|scheduling|generation|conversion|recording|transcription|automation|hosting|scanning|testing|modelling)$/i.test(tag)) {
      result.add(tag.replace(/\b\w/g, letter => letter.toUpperCase()));
    }
  }
  return result;
}

export function alternativeIndex(tools: Listing[]) {
  const groups = new Map<string, Listing[]>();
  for (const tool of tools) {
    for (const task of tasks(tool)) {
      const members = groups.get(task) ?? [];
      members.push(tool);
      groups.set(task, members);
    }
  }
  return groups;
}

export function relatedTasks(groups: Map<string, Listing[]>, source: Listing) {
  const matches = new Map<string, string[]>();
  for (const task of tasks(source)) {
    for (const candidate of groups.get(task) ?? []) {
      if (candidate.id === source.id) continue;
      const shared = matches.get(candidate.id) ?? [];
      shared.push(task);
      matches.set(candidate.id, shared);
    }
  }
  return matches;
}
