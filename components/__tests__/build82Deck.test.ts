import assert from "node:assert/strict";
import { describe, it } from "node:test";

import data from "../flightgame/cockpit/a320.data.json";
import { deckLayout } from "../flightgame/cockpit/deckLayout";
import { unpack } from "../flightgame/outside/three/replayGeometry";

describe("Build 82 A320", () => {
  it("has a textured cabin, baked shading and a separate gear lever", () => {
    assert.equal(data.parts.filter(part => part.gearLever).length, 1);
    for (const part of data.parts) {
      assert.ok(Object.hasOwn(data.maps, part.texture));
      const mesh = unpack(part, 50000);
      const count = mesh.attributes.position.count;
      assert.equal(atob(part.ao).length, count);
      assert.equal(mesh.attributes.normal.count, count);
      assert.equal(mesh.attributes.uv.count, count);
      assert.ok(mesh.index!.array.every(v => v < count));
      mesh.dispose();
    }
  });

  it("keeps the pilot displays below the windshield and in reach in both views", () => {
    for (const [w, h] of [[393, 560], [852, 225], [1024, 600]]) {
      const pilot = deckLayout(w, h, false);
      const wide = deckLayout(w, h, true);
      assert.ok(pilot.pfd.width > wide.pfd.width);
      for (const deck of [pilot, wide]) {
        assert.ok(deck.lip > 0 && deck.lip < deck.pfd.top);
        assert.ok(deck.pfd.left + deck.pfd.width < deck.nd.left);
        assert.ok(deck.nd.left + deck.nd.width < w);
        assert.ok(deck.pfd.top + deck.pfd.height <= h);
        assert.ok(deck.firstOfficerNd.left < deck.firstOfficerPfd.left);
      }
    }
  });
});
