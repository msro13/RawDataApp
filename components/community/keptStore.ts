// The account's replays on this device (keptReplays.ts), in the app's files.
import { persistText, readText, removeText } from "@/components/storage/textStore";

import { createKept } from "./keptReplays";

export const keptReplays = createKept({ read: readText, write: persistText, remove: removeText });
