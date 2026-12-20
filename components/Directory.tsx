"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Star, Grid2X2, List, Search, SearchX, X } from "lucide-react";
import { parsePlatforms, type Platform } from "@/lib/platforms";
import { recommend, type Listing } from "@/lib/recommendations";
import { alternativeIndex } from "@/lib/alternatives";
import { orderedPicks } from "@/lib/featured";
import { PublicHeader } from "./PublicHeader";
import { ToolCard } from "./ToolCard";
import { Explore, ShareLink } from "./Explore";
import { Filters } from "./Filters";

type Change = Partial<Record<"q" | "order" | "view" | "category" | "tag" | "similar" | "kit" | "recent" | "browse", string> & {
  platform: Platform[];
}>;

export function Directory({ tools, isAdmin }: { tools: Listing[]; isAdmin: boolean }) {
  const params = useSearchParams();
  const query = (params.get("q") ?? "").slice(0, 180);
  const [input, setInput] = useState(query);
  const search = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLHeadingElement>(null);
  const list = params.get("view") === "list";
  const kit = params.get("kit") ?? "";
  const recent = params.get("recent") === "1";
  const panel = params.get("browse") ?? "";
  const category = params.get("category") || "";
  const tag = params.get("tag") || "";
  const similar = tools.find(tool => tool.id === params.get("similar"));
  const platforms = parsePlatforms(params.getAll("platform"));
  const active = Boolean(kit || recent || query.trim() || category || tag || platforms.length || similar);
  const ranked = Boolean(query.trim() || similar);
  const sort = params.get("order");
  const order = sort === "name" || sort === "newest" ? sort : ranked ? "match" : recent ? "newest" : "name";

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

  const withAlternatives = useMemo(() => {
    const ids = new Set<string>();
    for (const members of alternativeIndex(tools).values()) {
      if (members.length > 1) members.forEach(tool => ids.add(tool.id));
    }
    return ids;
  }, [tools]);

  const featured = active ? [] : orderedPicks(tools.filter(tool => tool.featured));
  const scope = kit ? tools.filter(tool => tool.toolkits?.includes(kit)) : recent ? tools.slice(0, 6) : tools;
  const matches = recommend(scope, { query, category, tag, platforms, order, similar });
  const collectionName = kit ? (scope.length ? kit : "Toolkit Unavailable")
    : recent ? "Recently Added" : "";
  const heading = similar ? "Alternatives to " + similar.name
    : collectionName || (ranked ? "Your Matches" : active ? "Filtered Tools" : "All Tools");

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
    change({ kit: "", recent: "", browse: "", q: "", order: "", similar: "", category: "", platform: [], tag: "", ...values });
  }

  function find(value: string, typing = false) {
    setInput(value);
    change({ browse: "", q: value, order: "", similar: "" }, typing);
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
              <h1>Find your next <em>tool.</em></h1>
              <p>A collection of apps, command line tools and resources I find useful and recommend.</p>
              <form className="finder" role="search" onSubmit={event => {
                event.preventDefault();
                find(input.trim(), true);
                showResults();
              }}>
                <Search aria-hidden="true" />
                <input aria-label="Find Tools" name="q" value={input} maxLength={180} autoComplete="off"
                  ref={search} onChange={event => find(event.target.value, true)}
                  onKeyDown={event => { if (event.key === "Escape") find("", true); }}
                  placeholder="Search the collection" />
                {input && <button type="button" className="erase" aria-label="Clear Search" onClick={() => {
                  find("");
                  search.current?.focus();
                }}><X /></button>}
                <button className="primary" aria-label="Search"><span>Search</span><ArrowRight /></button>
              </form>
            </div>
            <div className="hero-art" aria-hidden="true" />
          </div>
        </section>

        {!active && <Explore tools={tools} panel={panel} onPanel={browse => change({ browse })}
          onSelect={selection => { clear(selection); showResults(); }} />}

        {featured.length > 0 && (
          <section className="wrap featured" aria-labelledby="featured-heading">
            <div className="toolbar">
              <h2 id="featured-heading"><Star aria-hidden="true" /> My Favourite Tools</h2>
            </div>
            <div className="catalogue">
              {featured.map(tool => (
                <ToolCard key={tool.id} tool={tool} reason=""
                  onTag={value => { clear({ tag: value }); showResults(); }}
                  onSimilar={withAlternatives.has(tool.id) ? () => { clear({ similar: tool.id }); showResults(); } : undefined} />
              ))}
            </div>
          </section>
        )}

        <section className="wrap results" aria-label="Tools">
          <div className="toolbar">
            <h2 aria-live="polite" ref={results} tabIndex={-1}>{heading} <span className="counter">{matches.length}</span></h2>
            <Filters tools={scope} category={category} selected={platforms} order={order}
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
            <ShareLink key={params.toString()} />
          </div>}
          {matches.length ? (
            <div className={"catalogue" + (list ? " as-list" : "")}>
              {matches.map(({ tool, reason }) => (
                <ToolCard key={tool.id} tool={tool} reason={reason}
                  onTag={value => { clear({ tag: value }); showResults(); }}
                  onSimilar={withAlternatives.has(tool.id) ? () => { clear({ similar: tool.id }); showResults(); } : undefined} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <SearchX />
              <h3>{similar ? "No Matching Alternatives" : !tools.length ? "No Tools Published Yet" : "No Matching Tools"}</h3>
              {kit && !scope.length ? <p>This toolkit has no published tools.</p>
                : active && <p>Try a shorter search or clear your filters.</p>}
              {active && <button className="primary" onClick={() => clear()}>Explore All Tools</button>}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
