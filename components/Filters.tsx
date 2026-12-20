import { useEffect, useRef, useState } from "react";
import { ArrowDownUp, Check, ChevronDown, LayoutGrid, Monitor } from "lucide-react";
import { platforms, platformLabels, type Platform } from "@/lib/platforms";
import type { Listing } from "@/lib/recommendations";

type Props = {
  tools: Listing[];
  selected: Platform[];
  category: string;
  order: string;
  ranked: boolean;
  onChange: (values: { platform?: Platform[]; category?: string; order?: string }) => void;
};

export function Filters({ tools, selected, category, order, ranked, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const categories = new Map<string, number>();
  for (const tool of tools) categories.set(tool.category, (categories.get(tool.category) || 0) + 1);

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, [open]);

  return (
    <div className="filters">
      <label className={"picker" + (category ? " applied" : "")}>
        <LayoutGrid />
        <span>{category || "All Categories"}</span>
        <ChevronDown />
        <select aria-label="Category" value={category} onChange={event => onChange({ category: event.target.value })}>
          <option value="">All Categories</option>
          {[...categories.keys()].sort().map(name => (
            <option key={name} value={name}>{name} ({categories.get(name)})</option>
          ))}
        </select>
      </label>
      <div className="systems" ref={container} onKeyDown={event => {
        if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
      }}>
        <button className={"picker" + (selected.length ? " applied" : "")}
          ref={trigger} aria-expanded={open} onClick={() => setOpen(!open)}>
          <Monitor /><span>{selected.length === 0 ? "All Platforms" : selected.length === 1
            ? platformLabels[selected[0]] : selected.length + " platforms"}</span><ChevronDown />
        </button>
        {open && <fieldset className="platform-choices">
          <legend className="sr-only">Match any selected platform</legend>
          {platforms.map(system => (
            <label key={system}>
              <input className="sr-only" type="checkbox" checked={selected.includes(system)}
                onChange={event => onChange({ platform: event.target.checked
                  ? [...selected, system] : selected.filter(item => item !== system) })} />
              {platformLabels[system]}{selected.includes(system) && <Check />}
            </label>
          ))}
          <button onClick={() => { onChange({ platform: [] }); setOpen(false); }}>Clear Platforms</button>
        </fieldset>}
      </div>
      <label className="picker sort">
        <ArrowDownUp />
        <span>{order === "name" ? "Name A–Z" : order === "newest" ? "Newest" : "Best Match"}</span>
        <ChevronDown />
        <select aria-label="Sort tools" value={order} onChange={event => onChange({ order: event.target.value })}>
          {ranked && <option value="match">Best Match</option>}
          <option value="newest">Newest First</option>
          <option value="name">Name A–Z</option>
        </select>
      </label>
    </div>
  );
}
