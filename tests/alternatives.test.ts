import assert from "node:assert/strict";
import test from "node:test";
import { recommend, type Listing } from "../lib/recommendations";

function tool(name: string, description: string, ...tags: string[]): Listing {
  return { id: name, name, description, tags, category: "Utilities", platforms: ["MACOS"],
    toolkits: ["My setup"], logoUrl: null, url: "https://example.org" };
}

function matches(source: Listing, ...others: Listing[]) {
  return recommend([source, ...others], { query: "", tag: "", category: "", platforms: [],
    similar: source, order: "match" }).map(match => match.tool.name);
}

test("notes are distinct from bookmark libraries, meetings and Markdown viewers", () => {
  const source = tool("Notes", "Write linked notes.", "Markdown");
  assert.deepEqual(matches(source,
    tool("Reader", "View documents.", "Markdown"),
    tool("Meetings", "Summarise meetings.", "Notes", "Transcription"),
    tool("Library", "Save links.", "Bookmarks"),
    tool("Notebook", "Organise a notebook.", "Note Taking")), ["Notebook"]);
});

test("language model runners exclude image processors and API gateways", () => {
  assert.deepEqual(matches(tool("Runner", "Run language models locally.", "Local AI"),
    tool("Upscaler", "Enlarge images.", "Local AI"),
    tool("Gateway", "Route requests.", "LLM", "API"),
    tool("Desktop", "Chat offline.", "Local AI", "LLM")), ["Desktop"]);
});

test("a technology alone cannot qualify a monitor or updater for container management", () => {
  assert.deepEqual(matches(tool("Panel", "Manage containers.", "Docker"),
    tool("Watch", "Monitor Docker containers.", "Docker"),
    tool("Update", "Update running containers.", "Docker"),
    tool("Stacks", "Deploy Docker Compose stacks.", "Docker")), ["Stacks"]);
});

test("recognise new specific tasks across categories and respect platform filters", () => {
  const source = tool("A", "Track time.", "Time Tracking");
  const b = { ...tool("B", "Log billable hours.", "time tracking"), category: "Business" };
  const c = { ...tool("C", "Start a timer.", "Time Tracking"), platforms: ["LINUX"] as Listing["platforms"], featured: true };
  assert.deepEqual(matches(source, c, b), ["B", "C"]);
  assert.deepEqual(recommend([source, b, c], { similar: source, query: "", category: "", tag: "",
    platforms: ["LINUX"], order: "match" }).map(match => match.tool.name), ["C"]);
});
