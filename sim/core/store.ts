// Holds the latest simulation snapshot for the displays. The simulation
// publishes every frame; each subscriber is notified at most at its own rate
// (wall time), so a 10 Hz ECAM page doesn't re-render at 60 Hz.
// subscribe/get have the shapes React's useSyncExternalStore expects.
type Subscription<S> = {
  listener: (snapshot: S) => void;
  minIntervalMs: number;
  last: number;
};

const defaultNow = () => globalThis.performance?.now() ?? Date.now();

export class SimStore<S> {
  private value: S;
  private readonly subs = new Set<Subscription<S>>();
  private readonly now: () => number;

  constructor(initial: S, now: () => number = defaultNow) {
    this.value = initial;
    this.now = now;
  }

  get = (): S => this.value;

  publish(next: S): void {
    this.value = next;
    const t = this.now();
    for (const sub of this.subs) {
      if (t - sub.last >= sub.minIntervalMs) {
        sub.last = t;
        sub.listener(next);
      }
    }
  }

  // Notifies every subscriber now, whatever its rate (after a jump or a
  // snapshot restore).
  flush(): void {
    const t = this.now();
    for (const sub of this.subs) {
      sub.last = t;
      sub.listener(this.value);
    }
  }

  // hz omitted: notified on every publish.
  subscribe = (listener: (snapshot: S) => void, hz?: number): (() => void) => {
    const sub: Subscription<S> = {
      listener,
      minIntervalMs: hz ? 1000 / hz : 0,
      last: -Infinity,
    };
    this.subs.add(sub);
    return () => {
      this.subs.delete(sub);
    };
  };
}
