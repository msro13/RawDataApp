import { dragLook, easeLook, NO_LOOK, pinchLook, type CameraMode } from "./shot";

const DOUBLE_TAP_MS = 300;
const TAP_SLOP_PX = 10;
const EASE_HOME_S = 0.12;

type Contact = Pick<PointerEvent, "pointerId" | "clientX" | "clientY">;
const distance = (a: Contact, b: Contact) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

// Keep the latest position of both fingers so either can carry on dragging
// after a pinch. A pinch can never count as two taps.
export class ReplayGestures {
  mode: CameraMode = "follow";
  look = NO_LOOK;
  used = false;
  private contacts = new Map<number, Contact>();
  private moved = 0;
  private lastTap = -Infinity;
  private returning = false;

  select(mode: CameraMode) {
    this.mode = mode;
    this.look = NO_LOOK;
    this.returning = false;
    this.contacts.clear();
    this.lastTap = -Infinity;
  }

  centre() {
    this.returning = true;
    this.lastTap = -Infinity;
  }

  step(dt: number) {
    if (!this.returning) return;
    this.look = easeLook(this.look, 1 - Math.exp(-dt / EASE_HOME_S));
    if (this.look === NO_LOOK) this.returning = false;
  }

  down(e: Contact) {
    if (this.contacts.size === 2) return;
    this.contacts.set(e.pointerId, e);
    this.moved = this.contacts.size === 1 ? 0 : Infinity;
    this.returning = false;
  }

  move(e: Contact) {
    const prev = this.contacts.get(e.pointerId);
    if (!prev) return;
    if (this.contacts.size === 2) {
      const [a, b] = this.contacts.values();
      const other = prev === a ? b : a;
      this.look = pinchLook(this.look, distance(prev, other), distance(e, other));
    } else {
      const dx = e.clientX - prev.clientX, dy = e.clientY - prev.clientY;
      this.moved += Math.abs(dx) + Math.abs(dy);
      if (this.mode === "follow") this.look = dragLook(this.look, dx, dy);
    }
    this.contacts.set(e.pointerId, e);
    if (this.moved > TAP_SLOP_PX) this.used = true;
  }

  // Cancellation and lost capture have no tap time.
  up(id: number, time?: number) {
    if (!this.contacts.delete(id)) return;
    if (time === undefined || this.moved > TAP_SLOP_PX) this.lastTap = -Infinity;
    else if (time - this.lastTap < DOUBLE_TAP_MS) this.centre();
    else this.lastTap = time;
  }

  wheel(deltaY: number) {
    this.used = true;
    this.returning = false;
    this.look = pinchLook(this.look, 100, 100 * Math.exp(-deltaY * 0.002));
  }
}
