// Fixed-step simulation clock. The simulation always advances in steps of
// SIM_DT, whatever the display frame rate, so a run is deterministic and the
// same in the browser and in Node. Wall time is multiplied by `speed` (time
// compression) and capped per frame, so a stall (background tab, GC) slows the
// simulation down instead of making it jump.
export const SIM_DT = 1 / 60;
export const MIN_SPEED = 0.25;
export const MAX_SPEED = 8;

export type Tick = (dt: number, simTime: number) => void;

export class SimClock {
  readonly dt: number;
  readonly maxFrameS: number;
  private stepCount = 0;
  private accumulator = 0;
  private rate = 1;
  private halted = false;

  constructor({ dt = SIM_DT, maxFrameS = 0.25 } = {}) {
    this.dt = dt;
    this.maxFrameS = maxFrameS;
  }

  // Simulated seconds since the start (exact multiple of dt).
  get simTime(): number {
    return this.stepCount * this.dt;
  }

  get steps(): number {
    return this.stepCount;
  }

  get speed(): number {
    return this.rate;
  }

  set speed(x: number) {
    this.rate = Math.min(MAX_SPEED, Math.max(MIN_SPEED, x));
  }

  get paused(): boolean {
    return this.halted;
  }

  pause(): void {
    this.halted = true;
  }

  resume(): void {
    this.halted = false;
  }

  // Fraction of the next step already accumulated (0..1), for drawing between
  // two simulation states.
  get alpha(): number {
    return this.accumulator / this.dt;
  }

  // Feeds `wallS` seconds of real time and runs the whole steps it amounts
  // to. `tick` receives the step length and the simulated time at the start
  // of the step. Returns the number of steps run.
  advance(wallS: number, tick: Tick): number {
    if (this.halted) return 0;
    this.accumulator += Math.min(Math.max(wallS, 0), this.maxFrameS) * this.rate;
    let n = 0;
    while (this.accumulator >= this.dt) {
      tick(this.dt, this.simTime);
      this.stepCount++;
      this.accumulator -= this.dt;
      n++;
    }
    return n;
  }

  // Runs exactly n steps, ignoring pause and speed: headless runs and
  // single-stepping.
  run(n: number, tick: Tick): void {
    for (let k = 0; k < n; k++) {
      tick(this.dt, this.simTime);
      this.stepCount++;
    }
  }

  // Puts the clock at a given simulated time (snapshot restore).
  seek(simTime: number): void {
    this.stepCount = Math.round(simTime / this.dt);
    this.accumulator = 0;
  }
}
