"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Bookmark, FileText, Film, FolderSync, Grid2X2, List, Search, SearchX, X } from "lucide-react";
import { parsePlatforms, type Platform } from "@/lib/platforms";
import { recommend, type Listing } from "@/lib/recommendations";
import { PublicHeader } from "./PublicHeader";
import { ToolCard } from "./ToolCard";
import { Filters } from "./Filters";

const prompts = [
  { label: "Take notes", icon: FileText },
  { label: "Edit video", icon: Film },
  { label: "Sync files", icon: FolderSync }
];

const storageKey = "collection.saved.v1";

function readSaved() {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (Array.isArray(ids)) return ids.filter((id): id is string => typeof id === "string");
  } catch { /* Storage can be unavailable in private browsing. */ }
  return [];
}

type Change = Partial<Record<"q" | "order" | "view" | "category" | "tag" | "similar" | "saved", string> & {
  platform: Platform[];
}>;

export function Directory({ tools, isAdmin }: { tools: Listing[]; isAdmin: boolean }) {
  const params = useSearchParams();
  const query = (params.get("q") ?? "").slice(0, 180);
  const [input, setInput] = useState(query);
  const [saved, setSaved] = useState<string[]>([]);
  const [warning, setWarning] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLHeadingElement>(null);
  const savedView = params.get("saved") === "1";
  const list = params.get("view") === "list";
  const category = params.get("category") || "";
  const tag = params.get("tag") || "";
  const similar = tools.find(tool => tool.id === params.get("similar"));
  const platforms = parsePlatforms(params.getAll("platform"));
  const active = Boolean(query.trim() || category || tag || platforms.length || similar);
  const ranked = Boolean(query.trim() || similar);
  const sort = params.get("order");
  const order = sort === "name" || sort === "newest" ? sort : ranked ? "match" : "newest";

  useEffect(() => {
    const sync = () => setSaved(readSaved());
    const shortcut = (event: KeyboardEvent) => {
      if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey && document.activeElement !== search.current) {
        event.preventDefault();
        search.current?.focus();
      }
    };
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("storage", sync);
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

  const savedTools = tools.filter(tool => saved.includes(tool.id));
  const scope = savedView ? savedTools : tools;
  const matches = recommend(scope, { query, category, tag, platforms, order, similar });
  const heading = similar ? "More like " + similar.name : ranked ? "Your matches"
    : savedView ? "Saved tools" : active ? "Filtered tools" : "All tools";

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

  function toggleSaved(id: string) {
    const next = saved.includes(id) ? saved.filter(item => item !== id) : [...saved, id];
    setSaved(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      setWarning(true);
    }
  }

  function showResults() {
    results.current?.closest("section")?.scrollIntoView({ block: "start" });
    results.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <PublicHeader isAdmin={isAdmin} count={savedTools.length} savedView={savedView}
        onSwitch={showSaved => clear({ saved: showSaved ? "1" : "" })} />
      <main>
        <section className={"hero" + (savedView ? " saved-hero" : "")}>
          <div className="wrap">
            <div className="intro">
              <h1>{savedView ? <>Your <em>shortlist.</em></> : <>Find your next <em>tool.</em></>}</h1>
              <p>{savedView ? "Your bookmarks are stored in this browser." : "Hand-picked apps, developer tools and resources for the job at hand."}</p>
              <form className="finder" role="search" onSubmit={event => {
                event.preventDefault();
                find(input.trim(), true);
                showResults();
              }}>
                <Search aria-hidden="true" />
                <input aria-label="Find tools" name="q" value={input} maxLength={180} autoComplete="off"
                  ref={search} onChange={event => find(event.target.value, true)}
                  onKeyDown={event => { if (event.key === "Escape") find("", true); }}
                  placeholder={savedView ? "Search saved tools" : "What do you want to do?"} />
                {input && <button type="button" className="erase" aria-label="Clear search" onClick={() => {
                  find("");
                  search.current?.focus();
                }}><X /></button>}
                <button className="primary" aria-label="Find tools"><span>Find tools</span><ArrowRight /></button>
              </form>
              {!savedView && examples.length > 0 && <div className="prompts">
                <span>Try</span>
                {examples.map(({ label, icon: Icon }) => (
                  <button key={label} onClick={() => find(label)}><Icon />{label}</button>
                ))}
              </div>}
            </div>
            <div className="hero-art" aria-hidden="true" />
          </div>
        </section>

        <section className="wrap results" aria-label="Tools">
          <div className="toolbar">
            <h2 aria-live="polite" ref={results} tabIndex={-1}>{heading} <span className="counter">{matches.length}</span></h2>
            <Filters tools={scope} category={category} selected={platforms} order={order}
              ranked={ranked} onChange={change} />
            <div className="views" role="group" aria-label="Display">
              <button aria-label="Grid view" aria-pressed={!list} onClick={() => change({ view: "" })}><Grid2X2 /></button>
              <button aria-label="List view" aria-pressed={list} onClick={() => change({ view: "list" })}><List /></button>
            </div>
          </div>
          {active && <div className="active-filters">
            {tag && <button onClick={() => change({ tag: "" })}>{tag}<X /></button>}
            {similar && <button onClick={() => change({ similar: "", order: "" })}>{similar.name}<X /></button>}
            <button onClick={() => clear()}>Clear all</button>
          </div>}
          {warning && <p role="status">Browser storage is unavailable. Bookmarks will last until you leave this page.</p>}
          {matches.length ? (
            <div className={"catalogue" + (list ? " as-list" : "")}>
              {matches.map(({ tool, reason }) => (
                <ToolCard key={tool.id} tool={tool} reason={reason} saved={saved.includes(tool.id)}
                  onSave={() => toggleSaved(tool.id)}
                  onTag={value => { clear({ tag: value }); showResults(); }}
                  onSimilar={() => { clear({ similar: tool.id, saved: "" }); showResults(); }} />
              ))}
            </div>
          ) : (
            <div className="empty">
              {savedView && !savedTools.length ? <Bookmark /> : <SearchX />}
              <h3>{!scope.length ? savedView ? "No saved tools yet" : "No tools published yet" : "No matching tools"}</h3>
              {savedView && !savedTools.length ? <p>Use the bookmark on a tool to keep it here.</p>
                : active && <p>Try a shorter search or clear your filters.</p>}
              {(savedView || active) && <button className="primary" onClick={() => clear({ saved: "" })}>Explore all tools</button>}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
