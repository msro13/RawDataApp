// The replay's aircraft and Home's, in each livery the pilot can choose.
import type { GameLivery } from "@/components/aircraft/choice";

import type { createA320 } from "./a320";

export type Exterior = Awaited<ReturnType<typeof createA320>>;

// Both Home and the replay import this table. Keep the multi-megabyte
// meshes out of Metro's common web chunk, even on a shared landing link.
export const EXTERIORS: Record<GameLivery, () => Promise<Exterior>> = {
  lufthansa: async () => (await import("./a320")).createA320("lufthansa"),
  vueling: async () => (await import("./a320")).createA320("vueling"),
  delta: async () => (await import("./a350")).createA350("delta"),
  iberia: async () => (await import("./a350")).createA350("iberia"),
};
