import { test } from "node:test";
import assert from "node:assert/strict";
import { recommend, type Listing } from "../lib/recommendations";

const notes: Listing = {
  id: "1", name: "Notebook", description: "Write in Markdown.", category: "Productivity",
  platforms: ["MACOS", "IOS"], tags: ["Notes"], logoUrl: null, url: "https://example.test/notes"
};
const video: Listing = {
  ...notes, id: "2", name: "Studio", description: "Video editing and colour grading.",
  category: "Video Editing", platforms: ["MACOS", "WINDOWS"], tags: ["Video", "Creative"]
};
const cli: Listing = {
  ...notes, id: "3", name: "Media", description: "Convert video from the terminal.",
  category: "Developer tools", platforms: ["LINUX", "WINDOWS"], tags: ["CLI", "Video"]
};

function search(query: string, filters: Partial<Parameters<typeof recommend>[1]> = {}) {
  return recommend([cli, video, notes], { query, category: "", tag: "", order: "match", platforms: [], ...filters });
}

test("tasks favour more evidence, with the reason grounded in the listing", () => {
  const results = search("I want to edit a video");
  assert.deepEqual(results.map(match => match.tool), [video, cli]);
  assert.match(results[0].reason, /Video Editing/);
  assert.match(results[1].reason, /Partial match for Video/);
  assert.match(search("command line")[0].reason, /CLI/);
  assert.equal(search("med")[0].tool, cli);
  assert.deepEqual(search("???"), []);
  assert.deepEqual(search("zzzzzz"), []);
});

test("natural platform constraints combine with the manual filters", () => {
  const results = search("Take notes on my Mac and iPhone");
  assert.deepEqual(results.map(match => match.tool), [notes]);
  assert.match(results[0].reason, /macOS and iOS/);
  assert.equal(search("take notes on Windows").length, 0);
  assert.equal(search("video", { platforms: ["IOS", "MACOS"], tag: "Creative" })[0].tool, video);
  assert.deepEqual(search("video", { category: "Productivity" }), []);
  assert.equal(search("iPhone")[0].tool, notes);
});

test("a video converter is not an alternative to an editor just because both handle video", () => {
  assert.deepEqual(search("", { similar: video }), []);
  const editor = { ...cli, tags: ["Video Editor"], description: "Cut footage and assemble clips." };
  const [match] = search("", { similar: editor });
  assert.equal(match.tool, video);
  assert.equal(match.reason, "Shared purpose · Video Editing");
});

test("manual sorting preserves matches and the supplied publication order", () => {
  assert.deepEqual(search("edit video", { order: "newest" }).map(match => match.tool), [cli, video]);
  assert.deepEqual(search("", { order: "name" }).map(match => match.tool), [cli, notes, video]);
});

test("alternatives exclude shared deployment labels alone and prioritise favourites in close matches", () => {
  const source = { ...notes, tags: ["Self-Hosted", "Notes"] };
  const other = { ...video, tags: ["Self-Hosted"] };
  const pick = { ...notes, id: "pick", featured: true };
  const peer = { ...notes, id: "peer" };
  const results = recommend([source, other, peer, pick], {
    query: "", category: "", tag: "", order: "match", platforms: [], similar: source
  });
  assert.deepEqual(results.map(result => result.tool.id), ["pick", "peer"]);
});
