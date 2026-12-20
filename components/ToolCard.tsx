import { ArrowUpRight, Layers2, Sparkles } from "lucide-react";
import { platformLabels } from "@/lib/platforms";
import type { Listing } from "@/lib/recommendations";
import { ToolLogo } from "./ToolLogo";

type Props = {
  tool: Listing;
  reason: string;
  onTag: (tag: string) => void;
  onSimilar?: () => void;
};

export function ToolCard({ tool, reason, onTag, onSimilar }: Props) {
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
        {onSimilar && <button onClick={onSimilar} aria-label={"Alternatives to " + tool.name}><Layers2 /> Alternatives</button>}
      </div>
    </article>
  );
}
