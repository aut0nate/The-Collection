import { useState } from "react";
import {
  ArrowUpRight, Blocks, BookOpen, Boxes, Check, ChevronDown, Clock3, Code2, Cpu,
  Folder, Gauge, Grid2X2, Image as ImageIcon, Link2, Network, Radio, Server,
  Shield, Sparkles, Terminal, Workflow
} from "lucide-react";
import type { Listing } from "@/lib/recommendations";
import { ToolLogo } from "./ToolLogo";

function categoryIcon(name: string) {
  const icons = [
    [/files|backup/i, Folder], [/network/i, Network], [/monitor/i, Gauge],
    [/notes|bookmark/i, BookOpen], [/design|media|video/i, ImageIcon],
    [/container|virtual/i, Boxes], [/\bAI\b|research/i, Sparkles],
    [/terminal|shell|cli/i, Terminal], [/automation/i, Workflow],
    [/development/i, Code2], [/security|privacy/i, Shield],
    [/feeds/i, Radio], [/web|homelab/i, Server], [/system/i, Cpu]
  ] as const;
  return icons.find(([pattern]) => pattern.test(name))?.[1] ?? Grid2X2;
}

export function ShareLink() {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState("");
  async function copy() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setManual(url);
    }
  }
  return (
    <div className="share-view">
      <button onClick={copy} aria-live="polite">
        {copied ? <Check /> : <Link2 />} {copied ? "Link copied" : "Copy link"}
      </button>
      {manual && <input aria-label="Link to this view" readOnly value={manual} onFocus={event => event.target.select()} />}
    </div>
  );
}

type Selection = { kit?: string; category?: string; recent?: string };

export function Explore({ tools, panel, onPanel, onSelect }: {
  tools: Listing[];
  panel: string;
  onPanel: (value: string) => void;
  onSelect: (selection: Selection) => void;
}) {
  const kits = new Map<string, Listing[]>();
  const categories = new Map<string, Listing[]>();
  for (const tool of tools) {
    for (const kit of tool.toolkits ?? []) {
      if (!kits.has(kit)) kits.set(kit, []);
      kits.get(kit)!.push(tool);
    }
    if (!categories.has(tool.category)) categories.set(tool.category, []);
    categories.get(tool.category)!.push(tool);
  }
  const isKit = panel === "kits";
  const groups = isKit ? kits : categories;
  const expanded = (isKit && kits.size > 0) || panel === "categories";
  if (!tools.length) return null;
  return (
    <section className="wrap explore" aria-label="Browse the collection">
      <div className="browse-links">
        {kits.size > 0 && <button aria-expanded={isKit} onClick={() => onPanel(isKit ? "" : "kits")}>
          <Blocks /> My Toolkits <ChevronDown />
        </button>}
        <button aria-expanded={panel === "categories"} onClick={() => onPanel(panel === "categories" ? "" : "categories")}>
          <Grid2X2 /> Categories <ChevronDown />
        </button>
        <button onClick={() => onSelect({ recent: "1" })}><Clock3 /> Recently Added <ArrowUpRight /></button>
      </div>
      {expanded && <div className="browse-groups">
        {[...groups].sort(([a], [b]) => a.localeCompare(b, "en-GB")).map(([name, members]) => {
          const Icon = categoryIcon(name);
          return (
            <button key={name} onClick={() => onSelect(isKit ? { kit: name } : { category: name })}>
              {isKit ? <span className="kit-logos">
                {members.slice(0, 3).map(tool => <ToolLogo key={tool.id} toolId={tool.id} name={tool.name} logoUrl={tool.logoUrl} />)}
              </span> : <Icon />}
              <span>{name}</span><span className="counter">{members.length}</span>
            </button>
          );
        })}
      </div>}
    </section>
  );
}
