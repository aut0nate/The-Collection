import { test } from "node:test";
import assert from "node:assert/strict";
import { suggestToolMetadata } from "../lib/tool-ai";
import { existingCategory, normaliseTags, tagVocabulary } from "../lib/tags";
import { toolFormSchema, website } from "../lib/tool-form";

test("tags collapse aliases, preserve vocabulary and keep distinct developer terms", () => {
  const vocabulary = tagVocabulary(["Open Source", "JavaScript", "iOS"]);
  assert.deepEqual(normaliseTags([
    " open-source ", "Open  Source", "OPEN_SOURCE", "CLI", "command line", "cli", "ios",
    "javascript", "API", "api", "C", "C++", "C#", "", " - "
  ], vocabulary), ["Open Source", "CLI", "iOS", "JavaScript", "API", "C", "C++", "C#"]);
  assert.equal(existingCategory(" apps   & services ", ["Apps & Services"]), "Apps & Services");
});

test("tools default to drafts and accept public web addresses without credentials", () => {
  const tool = { name: "Test", url: "https://example.test/", description: "Example", category: "Dev", platforms: ["WEB"] };
  assert.equal(toolFormSchema.parse(tool).status, "DRAFT");
  assert.equal(website.safeParse("file:///tmp/test").success, false);
  assert.equal(website.safeParse("https://name:password@example.test").success, false);
  assert.equal(toolFormSchema.safeParse({ ...tool, platforms: [] }).success, false);
});

test("AI suggestions reuse vocabulary, omit URL parameters and reject incomplete results", async t => {
  const key = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "local-test";
  t.after(() => {
    if (key === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = key;
  });
  const suggestion = {
    description: "Organise local notes and browse large collections of Markdown documents from a terminal.",
    category: "apps & services", tags: ["open-source", "command line", "CLI"]
  };
  let status = "completed";
  let content = JSON.stringify(suggestion);
  t.mock.method(globalThis, "fetch", async (_url: string, options: RequestInit) => {
    assert.equal(_url, "https://api.openai.com/v1/responses");
    const body = JSON.parse(String(options.body));
    assert.equal(body.model, "gpt-6-luna");
    assert.equal(body.store, false);
    assert.match(body.input[1].content, /primary task tag/);
    assert.match(body.input[1].content, /Terminal Emulator/);
    assert.equal(body.text.format.type, "json_schema");
    assert.equal(body.text.format.strict, true);
    assert.equal(body.reasoning.effort, "none");
    assert.equal(body.max_output_tokens, 350);
    assert.doesNotMatch(String(options.body), /private-value/);
    assert.match(String(options.body), /Apps & Services/);
    return Response.json({ status, output: [{ type: 'reasoning' }, { type: 'message', content: [{ type: 'output_text', text: content }] }] });
  });
  const request = () => suggestToolMetadata("https://example.test/app?key=private-value#private-value", ["Apps & Services"], ["Open Source"], async () => "Organise and browse local Markdown notes in your terminal.");
  assert.deepEqual(await request(), { ...suggestion, platforms: [], evidence: {}, category: "Apps & Services", tags: ["Open Source", "CLI"] });
  content = JSON.stringify({ ...suggestion, tags: ["GUI", "Docker Compose", "macOS", "command line"] });
  assert.deepEqual((await request()).tags, ["GUI", "CLI"]);
  content = JSON.stringify({ ...suggestion, category: "Made Up" });
  await assert.rejects(request);
  content = JSON.stringify({ ...suggestion, description: "A " + "long ".repeat(32) + "description." });
  await assert.rejects(request);
  status = "incomplete";
  content = JSON.stringify(suggestion);
  await assert.rejects(request, /incomplete/);
  status = "completed";
  content = "{}";
  await assert.rejects(request);
});
