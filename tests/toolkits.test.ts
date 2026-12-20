import { test } from "node:test";
import assert from "node:assert/strict";
import { toolkitNames } from "../lib/toolkits";

test("use only selected kits and reuse existing names without changing personal spelling", () => {
  assert.deepEqual(toolkitNames(["  my  Mac ", "My Mac", "", " iOS & iPadOS "], ["My Mac", "Homelab"]), ["My Mac", "iOS & iPadOS"]);
  assert.deepEqual(toolkitNames([], ["My Mac"]), []);
});
