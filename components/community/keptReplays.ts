// The account's own replays, kept on the device too (25 Dec 2026, the user:
// signed-in pilots "watch their replays even if they are not connected to
// the internet"). The account stays the original: this is its list as last
// seen and a file a recording, for the pilot who was last signed in, gone
// once they sign out. A recording never changes, so it is fetched once.
// Pure (the files are given, keptStore.ts); tested in
// components/__tests__/keptReplays.test.ts.
import { Offline } from "./offline";
import type { Entry, Recording } from "./library";

export type Files = {
  read: (name: string) => string | null;
  write: (name: string, text: string) => Promise<void>;
  remove: (name: string) => void;
};
// `have`: the ones whose recording is on the device.
type Index = { owner: string; items: Entry[]; have: string[] };

export const INDEX = "account-replays-v1.json";
export const fileOf = (id: string) => `account-replay-${id}.json`;
const ID = /^[0-9a-z]{1,40}$/i; // it names a file

function parseIndex(text: string | null): Index | null {
  try {
    const o = JSON.parse(text ?? "null") as Partial<Index> | null;
    if (typeof o?.owner !== "string" || !Array.isArray(o.items) || !Array.isArray(o.have)) return null;
    const items = o.items.filter((i) => ID.test(i?.id) && typeof i.created === "string");
    return { owner: o.owner, items, have: o.have.filter((id) => items.some((i) => i.id === id)) };
  } catch {
    return null;
  }
}

export function createKept(files: Files) {
  let index: Index | null | undefined; // undefined: not read yet
  let account: string | null | undefined; // who is signed in; undefined until known
  let writing: Promise<void> = Promise.resolve();
  let fetching: string | null = null; // whose recordings are being fetched
  const current = () => (index === undefined ? (index = parseIndex(files.read(INDEX))) : index);
  const of = (owner: string | null) => {
    const i = current();
    return i && i.owner === owner ? i : null;
  };
  // An answer that comes after its pilot signed out is not kept.
  const gone = (owner: string) => account !== undefined && account !== owner;
  // In turn, so that an older list never lands on a newer one.
  const persist = () => {
    const text = JSON.stringify(index);
    writing = writing.then(() => files.write(INDEX, text)).catch(() => {});
    return writing;
  };

  // Nobody is signed in: nothing stays.
  function clear() {
    account = null;
    drop();
  }

  function drop() {
    const i = current();
    if (!i) return;
    i.have.forEach((id) => files.remove(fileOf(id)));
    index = null;
    void persist();
  }

  // The account's list as it is now: what left it leaves the device.
  async function setList(owner: string, items: Entry[]) {
    if (gone(owner)) return;
    if (current() && !of(owner)) drop();
    const listed = items.filter((i) => ID.test(i.id));
    const had = of(owner)?.have ?? [];
    const have = had.filter((id) => listed.some((i) => i.id === id));
    had.filter((id) => !have.includes(id)).forEach((id) => files.remove(fileOf(id)));
    index = { owner, items: listed, have };
    await persist();
  }

  // Keeps one, unless it left the list, or its pilot signed out, meanwhile.
  async function put(owner: string, id: string, recording: Recording) {
    await files.write(fileOf(id), JSON.stringify(recording));
    const i = of(owner);
    if (!i?.items.some((e) => e.id === id)) return files.remove(fileOf(id));
    if (!i.have.includes(id)) i.have.push(id);
    await persist();
  }

  return {
    clear,
    signedIn(owner: string) {
      account = owner;
      if (current() && !of(owner)) drop();
    },
    setList,
    // Whose they are, before the account has answered (never, offline).
    owner: () => current()?.owner ?? null,
    // Those that play without a connection, newest first as the account has them.
    items: (owner: string | null): Entry[] => {
      const i = of(owner);
      return i ? i.items.filter((e) => i.have.includes(e.id)) : [];
    },
    recording(owner: string | null, id: string): Recording | null {
      const i = of(owner);
      if (!i?.have.includes(id)) return null;
      try {
        const r = JSON.parse(files.read(fileOf(id)) ?? "null") as Recording | null;
        if (r && r.track.frames.length > 1 && r.weather) return r;
      } catch { /* damaged: fetched again */ }
      i.have = i.have.filter((h) => h !== id);
      void persist();
      return null;
    },
    // One just saved to the account.
    async add(owner: string, entry: Entry, recording: Recording) {
      if (!ID.test(entry.id) || gone(owner)) return;
      await setList(owner, [entry, ...(of(owner)?.items ?? []).filter((i) => i.id !== entry.id)]);
      await put(owner, entry.id, recording);
    },
    // The list, then the recordings the device lacks, one at a time. One the
    // account no longer has is passed over; no connection or a full device
    // stops it until the next time.
    async sync(owner: string, items: Entry[], fetchOne: (id: string) => Promise<Recording>) {
      await setList(owner, items);
      if (fetching === owner) return; // under way: it goes on with this list
      fetching = owner;
      const passed = new Set<string>();
      try {
        for (;;) {
          const i = of(owner);
          const next = i?.items.find((e) => !i.have.includes(e.id) && !passed.has(e.id));
          if (!next) return;
          passed.add(next.id);
          let recording: Recording;
          try {
            recording = await fetchOne(next.id);
          } catch (e) {
            if (e instanceof Offline) return;
            continue;
          }
          await put(owner, next.id, recording);
        }
      } catch {
        // the device is full
      } finally {
        if (fetching === owner) fetching = null;
      }
    },
  };
}
