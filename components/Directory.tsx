"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Star, FileText, Cpu, FolderSync, Grid2X2, List, Search, SearchX, X } from "lucide-react";
import { parsePlatforms, type Platform } from "@/lib/platforms";
import { recommend, type Listing } from "@/lib/recommendations";
import { orderedPicks } from "@/lib/featured";
import { PublicHeader } from "./PublicHeader";
import { ToolCard } from "./ToolCard";
import { Filters } from "./Filters";

const prompts = [
  { label: "Take Notes", icon: FileText },
  { label: "Run AI Locally", icon: Cpu },
  { label: "Sync Files", icon: FolderSync }
];

type Change = Partial<Record<"q" | "order" | "view" | "category" | "tag" | "similar", string> & {
  platform: Platform[];
}>;

export function Directory({ tools, isAdmin }: { tools: Listing[]; isAdmin: boolean }) {
  const params = useSearchParams();
  const query = (params.get("q") ?? "").slice(0, 180);
  const [input, setInput] = useState(query);
  const search = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLHeadingElement>(null);
  const list = params.get("view") === "list";
  const category = params.get("category") || "";
  const tag = params.get("tag") || "";
  const similar = tools.find(tool => tool.id === params.get("similar"));
  const platforms = parsePlatforms(params.getAll("platform"));
  const active = Boolean(query.trim() || category || tag || platforms.length || similar);
  const ranked = Boolean(query.trim() || similar);
  const sort = params.get("order");
  const order = sort === "name" || sort === "newest" ? sort : ranked ? "match" : "name";

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey && document.activeElement !== search.current) {
        event.preventDefault();
        search.current?.focus();
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("keydown", shortcut);
    };
  }, []);

  useEffect(() => setInput(query), [query]);

  const examples = useMemo(() => {
    const relevant = prompts.filter(prompt =>
      recommend(tools, { query: prompt.label, tag: "", category: "", platforms: [], order: "match" }).length
    );
    const tags = [...new Set(tools.flatMap(tool => tool.tags))];
    return [...relevant, ...tags.map(label => ({ label, icon: Search }))].slice(0, 3);
  }, [tools]);

  const featured = active ? [] : orderedPicks(tools.filter(tool => tool.featured));
  const matches = recommend(tools, { query, category, tag, platforms, order, similar });
  const heading = similar ? "More Like " + similar.name : ranked ? "Your Matches"
    : active ? "Filtered Tools" : "All Tools";

  function change(values: Change, replace = false) {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(values)) {
      next.delete(key);
      if (Array.isArray(value)) value.forEach(item => next.append(key, item));
      else if (value) next.set(key, value);
    }
    const href = next.size ? "/?" + next : "/";
    if (replace) window.history.replaceState(null, "", href);
    else window.history.pushState(null, "", href);
  }

  function clear(values: Change = {}) {
    setInput("");
    change({ q: "", order: "", similar: "", category: "", platform: [], tag: "", ...values });
  }

  function find(value: string, typing = false) {
    setInput(value);
    change({ q: value, order: "", similar: "" }, typing);
  }

  function showResults() {
    results.current?.closest("section")?.scrollIntoView({ block: "start" });
    results.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <PublicHeader isAdmin={isAdmin} />
      <main>
        <section className="hero">
          <div className="wrap">
            <div className="intro">
              <h1>Find Your Next <em>Tool.</em></h1>
              <p>Hand-picked apps, developer tools and resources for the job at hand.</p>
              <form className="finder" role="search" onSubmit={event => {
                event.preventDefault();
                find(input.trim(), true);
                showResults();
              }}>
                <Search aria-hidden="true" />
                <input aria-label="Find Tools" name="q" value={input} maxLength={180} autoComplete="off"
                  ref={search} onChange={event => find(event.target.value, true)}
                  onKeyDown={event => { if (event.key === "Escape") find("", true); }}
                  placeholder="What do you want to do?" />
                {input && <button type="button" className="erase" aria-label="Clear Search" onClick={() => {
                  find("");
                  search.current?.focus();
                }}><X /></button>}
                <button className="primary" aria-label="Find Tools"><span>Find Tools</span><ArrowRight /></button>
              </form>
              {examples.length > 0 && <div className="prompts">
                <span>Try</span>
                {examples.map(({ label, icon: Icon }) => (
                  <button key={label} onClick={() => find(label)}><Icon />{label}</button>
                ))}
              </div>}
            </div>
            <div className="hero-art" aria-hidden="true" />
          </div>
        </section>

        {featured.length > 0 && (
          <section className="wrap featured" aria-labelledby="featured-heading">
            <div className="toolbar">
              <h2 id="featured-heading"><Star aria-hidden="true" /> Featured Tools</h2>
            </div>
            <div className="catalogue">
              {featured.map(tool => (
                <ToolCard key={tool.id} tool={tool} reason=""
                  onTag={value => clear({ tag: value })}
                  onSimilar={() => clear({ similar: tool.id })} />
              ))}
            </div>
          </section>
        )}

        <section className="wrap results" aria-label="Tools">
          <div className="toolbar">
            <h2 aria-live="polite" ref={results} tabIndex={-1}>{heading} <span className="counter">{matches.length}</span></h2>
            <Filters tools={tools} category={category} selected={platforms} order={order}
              ranked={ranked} onChange={change} />
            <div className="views" role="group" aria-label="Display">
              <button aria-label="Grid View" aria-pressed={!list} onClick={() => change({ view: "" })}><Grid2X2 /></button>
              <button aria-label="List View" aria-pressed={list} onClick={() => change({ view: "list" })}><List /></button>
            </div>
          </div>
          {active && <div className="active-filters">
            {tag && <button onClick={() => change({ tag: "" })}>{tag}<X /></button>}
            {similar && <button onClick={() => change({ similar: "", order: "" })}>{similar.name}<X /></button>}
            <button onClick={() => clear()}>Clear All</button>
          </div>}
          {matches.length ? (
            <div className={"catalogue" + (list ? " as-list" : "")}>
              {matches.map(({ tool, reason }) => (
                <ToolCard key={tool.id} tool={tool} reason={reason}
                  onTag={value => { clear({ tag: value }); showResults(); }}
                  onSimilar={() => { clear({ similar: tool.id }); showResults(); }} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <SearchX />
              <h3>{!tools.length ? "No Tools Published Yet" : "No Matching Tools"}</h3>
              {active && <p>Try a shorter search or clear your filters.</p>}
              {active && <button className="primary" onClick={() => clear()}>Explore All Tools</button>}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
