import test from "node:test";
import assert from "node:assert/strict";
import { orderedPicks, movePick } from "../lib/featured";

const picks = ["c", "a", "b"].map(id => ({ id, featuredPosition: null }));

test("unranked picks keep publication order after ranked picks without changing the catalogue", () => {
  const items = [...picks, { id: "d", featuredPosition: 0 }];
  assert.deepEqual(orderedPicks(items).map(t => t.id), ["d", "c", "a", "b"]);
  assert.equal(items[0].id, "c");
});

test("moves swap neighbours and reject stale or invalid requests", () => {
  assert.deepEqual(movePick(picks, "a", "up"), movePick(picks, "c", "down"));
  assert.deepEqual(movePick(picks, "b", "up")?.map(t => t.id), ["c", "b", "a"]);
  for (const [id, direction] of [["c","up"], ["b","down"], ["missing","down"], ["a","invalid"]]) {
    assert.equal(movePick(picks, id, direction), null);
  }
});
