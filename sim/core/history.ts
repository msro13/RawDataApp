// Rolling record of simulation states, one every `intervalS` of simulated
// time, for "back 30 s" and chapter restarts. States are stored by reference:
// the simulation never mutates a state it has returned, so no copy is needed.
export type Recorded<S> = { t: number; state: S };

export class SnapshotHistory<S> {
  private readonly items: Recorded<S>[] = [];

  constructor(
    readonly intervalS = 5,
    readonly capacity = 240 // 20 min at 5 s
  ) {}

  get size(): number {
    return this.items.length;
  }

  // Keeps the state if at least intervalS has passed since the last one.
  record(t: number, state: S): void {
    const last = this.items[this.items.length - 1];
    if (last && t - last.t < this.intervalS - 1e-9) return;
    this.items.push({ t, state });
    if (this.items.length > this.capacity) this.items.shift();
  }

  // Latest state recorded at or before t.
  atOrBefore(t: number): Recorded<S> | undefined {
    for (let k = this.items.length - 1; k >= 0; k--) {
      if (this.items[k].t <= t + 1e-9) return this.items[k];
    }
    return undefined;
  }

  // Forgets everything after t (the run continues from an earlier state).
  truncateAfter(t: number): void {
    while (this.items.length && this.items[this.items.length - 1].t > t + 1e-9) {
      this.items.pop();
    }
  }

  clear(): void {
    this.items.length = 0;
  }
}
