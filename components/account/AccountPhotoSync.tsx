// Mounted once beside AccountNameSync (app/_layout.tsx): keeps the pilot's
// photo on the device and on the account in step while signed in (8 Dec
// 2026, the user: the photo follows the pilot to their other iPhone or
// iPad). The later of the two wins (tester/photo.ts, photoSync): a photo
// set or removed here goes up; one set or removed on another device comes
// down. Best effort: offline, it tries again with the next change or
// launch. Draws nothing. Off iOS there is no account, and it does nothing.
import { useEffect, useRef, useState } from "react";

import { photoSync } from "@/components/tester/photo";
import { photoStore } from "@/components/tester/photoStore";

import { useAccount } from "./useAccount";

// The account's photo as a data URL, kept on the device like one chosen here.
async function fetchDataUrl(url: string): Promise<string> {
  const blob = await (await fetch(url)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => (typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("No photo")));
    reader.onerror = () => reject(reader.error ?? new Error("No photo"));
    reader.readAsDataURL(blob);
  });
}

export default function AccountPhotoSync() {
  const account = useAccount();
  const local = photoStore.use();
  const { signedIn, loaded, photo: remote, photoUrl } = account;
  // The latest account, used, not watched (Clerk hands a new one each render).
  const latest = useRef(account);
  useEffect(() => {
    latest.current = account;
  });
  // One step at a time; a change during one is looked at once it is over.
  const busy = useRef(false);
  const again = useRef(false);
  const [tick, setTick] = useState(0);

  const localAt = local?.at ?? null;
  const remoteAt = remote?.at ?? null;
  useEffect(() => {
    if (!signedIn || !loaded || local === undefined) return;
    if (busy.current) {
      again.current = true;
      return;
    }
    const action = photoSync(local, remote);
    if (action === "none") return;
    busy.current = true;
    const run = async () => {
      if (action === "upload" && local) await latest.current.saveAccountPhoto(local.uri, local.at);
      else if (action === "remove" && local) await latest.current.saveAccountPhoto(null, local.at);
      else if (action === "download" && remote && photoUrl) photoStore.set({ v: 1, uri: await fetchDataUrl(photoUrl), at: remote.at });
      else if (action === "forget" && remote) photoStore.set({ v: 1, uri: null, at: remote.at });
    };
    void run()
      .catch(() => {})
      .finally(() => {
        busy.current = false;
        if (again.current) {
          again.current = false;
          setTick((t) => t + 1);
        }
      });
    // Acted on when either side's time changes (or the account's image
    // arrives), not on every new object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, loaded, localAt, remoteAt, photoUrl, tick]);

  return null;
}
