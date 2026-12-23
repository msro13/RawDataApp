// The replay's aircraft and Home's, in each livery the pilot can choose.
import type { GameLivery } from "@/components/aircraft/choice";

import { createA320 } from "./a320";
import { createA350 } from "./a350";

export type Exterior = Awaited<ReturnType<typeof createA320>>;

export const EXTERIORS: Record<GameLivery, () => Promise<Exterior>> = {
  lufthansa: () => createA320("lufthansa"),
  vueling: () => createA320("vueling"),
  delta: () => createA350("delta"),
  iberia: () => createA350("iberia"),
};
