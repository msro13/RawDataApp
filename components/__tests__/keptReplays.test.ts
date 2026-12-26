// The account's replays kept on the device (components/community/keptReplays.ts),
// to watch without a connection.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createKept, fileOf, INDEX, type Files } from "../community/keptReplays";
import type { Entry, Recording } from "../community/library";
import { freshToken, Offline } from "../community/offline";

function device() {
  const files = new Map<string, string>();
  const io: Files = {
    read: (n) => files.get(n) ?? null,
    write: async (n, t) => { await Promise.resolve(); files.set(n, t); },
    remove: (n) => void files.delete(n),
  };
  return { files, io, kept: createKept(io), relaunched: () => createKept(io) };
}
const entry = (id: string): Entry => ({ id, created: "2026-12-25T10:00:00.000Z", score: 80, audience: "private" });
const recording = (score: number) => ({ track: { frames: [{ t: 0 }, { t: 1 }], crashed: false, sinkFpm: 100 }, weather: { visibilityM: 9999 }, score }) as unknown as Recording;
const ids = (items: Entry[]) => items.map((i) => i.id);

describe("the account's replays on the device", () => {
  it("fetches each recording once, and plays it after a relaunch without a connection", async () => {
    const { kept, relaunched } = device();
    const asked: string[] = [];
    const fetchOne = async (id: string) => { asked.push(id); return recording(id === "a" ? 1 : 2); };
    await kept.sync("me", [entry("a"), entry("b")], fetchOne);
    await kept.sync("me", [entry("a"), entry("b")], fetchOne);
    assert.deepEqual(asked, ["a", "b"]);

    const later = relaunched();
    assert.equal(later.owner(), "me");
    assert.deepEqual(ids(later.items("me")), ["a", "b"]);
    assert.equal(later.recording("me", "b")?.score, 2);
  });

  it("lists only what is on the device when the connection drops, and goes on the next time", async () => {
    const { kept } = device();
    const list = [entry("a"), entry("b"), entry("c")];
    await kept.sync("me", list, async (id) => { if (id === "b") throw new Offline(); return recording(1); });
    assert.deepEqual(ids(kept.items("me")), ["a"]);
    await kept.sync("me", list, async () => recording(1));
    assert.deepEqual(ids(kept.items("me")), ["a", "b", "c"]);
  });

  it("passes over one the account no longer has", async () => {
    const { kept } = device();
    await kept.sync("me", [entry("a"), entry("b")], async (id) => { if (id === "a") throw Error("missing"); return recording(1); });
    assert.deepEqual(ids(kept.items("me")), ["b"]);
  });

  it("removes what the account deleted, here or on another device", async () => {
    const { kept, files } = device();
    await kept.sync("me", [entry("a"), entry("b")], async () => recording(1));
    await kept.setList("me", [entry("b")]);
    assert.ok(!files.has(fileOf("a")));
    assert.equal(kept.recording("me", "a"), null);
    assert.deepEqual(ids(kept.items("me")), ["b"]);
  });

  it("keeps one just saved, first on the list", async () => {
    const { kept } = device();
    await kept.sync("me", [entry("a")], async () => recording(1));
    await kept.add("me", entry("b"), recording(9));
    assert.deepEqual(ids(kept.items("me")), ["b", "a"]);
    assert.equal(kept.recording("me", "b")?.score, 9);
  });

  it("shows nothing to another pilot, and leaves nothing after signing out", async () => {
    const { kept, files, relaunched } = device();
    await kept.sync("me", [entry("a")], async () => recording(1));
    assert.deepEqual(kept.items("other"), []);
    assert.equal(kept.recording("other", "a"), null);
    assert.equal(kept.recording(null, "a"), null);
    kept.clear();
    kept.signedIn("other");
    await kept.setList("other", []);
    assert.deepEqual([...files.keys()], [INDEX]);
    assert.equal(relaunched().owner(), "other");
  });

  it("keeps nothing of a pilot who signs out while one is being fetched", async () => {
    const { kept, files } = device();
    await kept.sync("me", [entry("a"), entry("b")], async () => { kept.clear(); return recording(1); });
    assert.equal(kept.owner(), null);
    assert.ok(!files.has(fileOf("a")) && !files.has(fileOf("b")));
  });

  it("does not keep a save, or a list, answered after its pilot signed out", async () => {
    const { kept, files, relaunched } = device();
    kept.signedIn("me");
    await kept.add("me", entry("a"), recording(1));
    kept.clear();
    await kept.add("me", entry("b"), recording(1));
    await kept.sync("me", [entry("a")], async () => recording(1));
    assert.equal(relaunched().owner(), null);
    kept.signedIn("other");
    await kept.add("me", entry("b"), recording(1));
    assert.equal(kept.owner(), null);
    assert.ok(!files.has(fileOf("a")) && !files.has(fileOf("b")));
    kept.signedIn("me");
    await kept.add("me", entry("b"), recording(1));
    assert.deepEqual(ids(kept.items("me")), ["b"]);
  });

  it("fetches a damaged one again, and starts over from a damaged list", async () => {
    const { kept, files, relaunched } = device();
    await kept.sync("me", [entry("a")], async () => recording(1));
    files.set(fileOf("a"), "{");
    assert.equal(kept.recording("me", "a"), null);
    await kept.sync("me", [entry("a")], async () => recording(5));
    assert.equal(kept.recording("me", "a")?.score, 5);
    files.set(INDEX, "{");
    assert.equal(relaunched().owner(), null);
  });

  it("keeps what it has when the device is full", async () => {
    const { io, kept } = device();
    const write = io.write;
    io.write = async (n, t) => { if (n === fileOf("b")) throw Error("full"); return write(n, t); };
    await kept.sync("me", [entry("a"), entry("b")], async () => recording(1));
    assert.deepEqual(ids(kept.items("me")), ["a"]);
  });

  it("never names a file by an ID that is not one", async () => {
    const { kept, files } = device();
    await kept.sync("me", [entry("../../x")], async () => recording(1));
    assert.deepEqual([...files.keys()], [INDEX]);
  });
});

describe("the account's token", () => {
  it("is given up when it does not come, or fails", async () => {
    assert.equal(await freshToken(async () => "t"), "t");
    await assert.rejects(freshToken(() => new Promise(() => {}), undefined, 5), Offline);
    await assert.rejects(freshToken(async () => { throw Error("network"); }), Offline);
  });
});
