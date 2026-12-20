import assert from "node:assert/strict";
import test from "node:test";
import { iconSource, iconSources, manualLogo } from "../lib/auto-logo";

test("only the hostname or GitHub owner goes to the provider", () => {
  assert.equal(iconSource("https://app.site.org/path?q=private"), "https://www.google.com/s2/favicons?domain=app.site.org&sz=128");
  assert.equal(iconSource("https://github.com/cli/cli"), "https://avatars.githubusercontent.com/cli?s=128");
  for (const url of ["bad", "http://localhost", "https://127.0.0.1", "https://user@site.org", "file:///tmp"]) {
    assert.equal(iconSource(url), null);
  }
});

test("uploads override URLs and both can be cleared", () => {
  const old = "/uploads/old.png";
  assert.equal(manualLogo("new", "url", old), "new");
  assert.equal(manualLogo(null, "url", old), "url");
  assert.equal(manualLogo(null, "", old), old);
  assert.equal(manualLogo(null, "", old, true), null);
  assert.equal(manualLogo(null, "", "https://site.org/icon"), null);
});

test("Davit prefers the supplied artwork and retains a favicon fallback", () => {
  assert.deepEqual(iconSources("https://davit.app/"), [
    "https://davit.app/img/icon-256.png?v=2",
    "https://www.google.com/s2/favicons?domain=davit.app&sz=128"
  ]);
});
