import { ArrowUpRight, Bookmark, Layers2, Sparkles } from "lucide-react";
import { platformLabels } from "@/lib/platforms";
import type { Listing } from "@/lib/recommendations";
import { ToolLogo } from "./ToolLogo";

type Props = {
  tool: Listing;
  reason: string;
  saved: boolean;
  onSave: () => void;
  onTag: (tag: string) => void;
  onSimilar: () => void;
};

export function ToolCard({ tool, reason, saved, onSave, onTag, onSimilar }: Props) {
  return (
    <article className="listing">
      <div className="identity">
        <ToolLogo toolId={tool.id} name={tool.name} logoUrl={tool.logoUrl} />
        <div>
          <h3>
            <a href={tool.url} target="_blank" rel="noreferrer">
              {tool.name} <ArrowUpRight aria-hidden="true" />
            </a>
          </h3>
          <p>{tool.category}</p>
        </div>
        <button
          className="save"
          onClick={onSave}
          aria-label={"Save " + tool.name}
          title={saved ? "Remove from saved" : "Save on this device"}
          aria-pressed={saved}
        >
          <Bookmark fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <p className="description">{tool.description}</p>
      {reason && <p className="reason"><Sparkles /> {reason}</p>}
      <div className="tag-row">
        {tool.tags.map(tag => (
          <button key={tag} onClick={() => onTag(tag)} title={"Browse " + tag}>{tag}</button>
        ))}
      </div>
      <div className="card-base">
        <span>{tool.platforms.map(system => platformLabels[system]).join(" · ")}</span>
        <button onClick={onSimilar} aria-label={"More like " + tool.name}><Layers2 /> Similar</button>
      </div>
    </article>
  );
}
