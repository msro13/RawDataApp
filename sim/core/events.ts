// Time-ordered log of what happens in a session (callouts, checklist items,
// FMA changes, R/T…). Drives the subtitles, the R/T log and the SOP tracker,
// and is what the headless tests assert on.
export type SimEvent = { t: number; type: string };

export class EventLog<E extends SimEvent = SimEvent> {
  private readonly log: E[] = [];
  private readonly listeners = new Set<(event: E) => void>();

  get events(): readonly E[] {
    return this.log;
  }

  emit(event: E): void {
    const last = this.log[this.log.length - 1];
    if (last && event.t < last.t) {
      throw new Error(`Event "${event.type}" at ${event.t} s is earlier than the last one (${last.t} s)`);
    }
    this.log.push(event);
    for (const listener of this.listeners) listener(event);
  }

  subscribe(listener: (event: E) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  // Events at or after t.
  since(t: number): E[] {
    let lo = 0;
    let hi = this.log.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.log[mid].t < t) lo = mid + 1;
      else hi = mid;
    }
    return this.log.slice(lo);
  }

  // Drops events after t (the run continues from an earlier state).
  truncateAfter(t: number): void {
    while (this.log.length && this.log[this.log.length - 1].t > t) this.log.pop();
  }
}
