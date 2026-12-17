// The pilot's pane only. This runs in the existing windshield frame loop
// above either renderer, below the glareshield. It never reads back the GPU.
import { ARC, bladeGeometry, PARK, sinceWipe, sweepAt, type Wet } from "./rain";
import type { OutsidePose, OutsideWeather } from "./scene";
import { rng } from "./three/textures";

type Context = CanvasRenderingContext2D;

// The bead's inverted horizon, dark upper rim, lower caustic and glint.
// Paint once at high resolution, then stamp it at different aspect ratios.
function bead() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 40;
  const c = canvas.getContext("2d")!;
  const lens = c.createLinearGradient(16, 2, 22, 38);
  lens.addColorStop(0, "rgba(1,9,20,.93)");
  lens.addColorStop(0.28, "rgba(8,18,33,.5)");
  lens.addColorStop(0.52, "rgba(44,58,71,.08)");
  lens.addColorStop(0.8, "rgba(214,235,251,.64)");
  lens.addColorStop(1, "rgba(255,255,255,.96)");
  c.beginPath();
  c.ellipse(20, 20, 17, 18, -0.2, 0, Math.PI * 2);
  c.fillStyle = lens;
  c.fill();
  c.strokeStyle = "rgba(8,16,23,.55)";
  c.lineWidth = 1.6;
  c.stroke();
  c.beginPath();
  c.ellipse(14, 8, 5, 2.1, -0.52, 0, Math.PI * 2);
  c.fillStyle = "#fff";
  c.fill();
  return canvas;
}

export class RainGlass {
  private drop = bead();
  private random = rng(730);
  private drops = Array.from({ length: 2100 }, () => ({
    x: this.random(), y: this.random(), offset: this.random(), size: this.random() ** 3,
    life: 0.45 + 1.4 * this.random(), drift: this.random() - 0.5,
  }));

  draw(c: Context, w: number, h: number, bottom: number, pose: OutsidePose, weather: OutsideWeather, rain: Wet, t: number) {
    const blade = bladeGeometry(w, bottom);
    const sweep = sweepAt(rain, t);
    const { density, angle, travel } = sweep;
    const scale = Math.max(0.64, w / 750);
    const speed = Math.max(0, Math.min(1.45, (pose.iasKt ?? 140) / 145));
    const wind = weather.wind;
    const cross = wind ? -wind.speedKt * Math.sin((wind.fromDeg - pose.headingDeg) * Math.PI / 180) / 40 : 0;
    const night = weather.timeOfDay === "night";
    c.clearRect(0, 0, w, h);
    c.save();
    // Spray haze outside the swept sector and a fine film inside it.
    c.fillStyle = night ? "#7799c7" : "#bed1df";
    c.globalAlpha = 0.083 * density;
    c.beginPath();
    c.rect(0, 0, w, h);
    c.moveTo(blade.x - blade.inner * Math.cos(PARK), blade.y - blade.inner * Math.sin(PARK));
    c.arc(blade.x, blade.y, blade.inner, Math.PI + PARK, Math.PI + PARK + ARC);
    c.arc(blade.x, blade.y, blade.outer, Math.PI + PARK + ARC, Math.PI + PARK, true);
    c.closePath();
    c.fill("evenodd");

    // Incoming streaks diverge from the flight path. Forward speed and
    // crosswind move their vanishing point. They pass behind the glass.
    c.strokeStyle = night ? "#bbd7ff" : "#eff9ff";
    c.lineWidth = 0.76 * scale;
    c.globalAlpha = 0.18 * density;
    c.beginPath();
    for (let i = 0; i < 330 * density; i++) {
      const d = this.drops[i];
      const depth = 1 - ((d.offset + t * (1.45 + speed + d.size)) % 1) * 0.86;
      const dx = (d.x - 0.5) * w / depth;
      const dy = (d.y - 0.5) * h / depth;
      const x = w * (0.5 - 0.11 * cross) + dx;
      const y = 0.37 * bottom + dy;
      const len = (0.03 + d.size * 0.06) / depth;
      c.moveTo(x, y);
      c.lineTo(x + (dx * speed + w * cross * 0.11) * len, y + (dy * speed + w * 0.11) * len);
    }
    c.stroke();

    // Small beads cling, large ones run up the sloping pane at speed and
    // down after rollout. A wiped bead stays gone for the rest of its life.
    const count = Math.min(this.drops.length, Math.round(3400 * density * Math.max(0.28, h / w)));
    for (let i = 0; i < count; i++) {
      const d = this.drops[i];
      const lifetime = t / d.life + d.offset;
      const n = Math.floor(lifetime);
      const f = lifetime - n;
      const age = f * d.life;
      const ox = ((d.x + n * 0.618034) % 1) * w;
      const oy = ((d.y + n * 0.414214) % 1) * h;
      const run = d.size ** 2 * age * age * w * 0.072;
      const x = ox + run * (d.drift * 0.26 + cross * 0.4);
      const y = oy + run * (0.38 - speed);
      const r = Math.hypot(blade.x - x, blade.y - y);
      const swept = r >= blade.inner && r <= blade.outer;
      const since = swept ? sinceWipe(sweep, Math.atan2(blade.y - y, blade.x - x)) : Infinity;
      if (age > since || y < -8 || y > h + 8) continue;
      const radius = (0.68 + 2.52 * d.size) * scale * Math.min(1, 0.52 + f * 5);
      const stretch = 1 + Math.min(1.4, run / (22 * scale));
      c.globalAlpha = Math.min(1, (1 - f) * 6) * (night ? 0.52 : 0.76);
      if (run > 2 * scale) {
        c.globalAlpha *= 0.32;
        c.drawImage(this.drop, x - radius * 0.4, Math.min(y, oy), radius * 0.82, Math.abs(y - oy) + radius);
        c.globalAlpha /= 0.32;
      }
      c.drawImage(this.drop, x - radius, y - radius * stretch, radius * 2, radius * 2 * stretch);
    }

    // A few concentric hairlines of water dragged behind the rubber.
    const dir = travel > 1 ? -1 : 1;
    c.globalAlpha = 0.13 * density * Math.abs(Math.sin(travel * Math.PI));
    c.lineWidth = 0.8 * scale;
    for (let i = 0; i < 32; i++) {
      const d = this.drops[i];
      const r = blade.inner + d.x * (blade.outer - blade.inner);
      c.beginPath();
      c.arc(blade.x, blade.y, r, Math.PI + angle, Math.PI + angle - dir * (0.04 + d.size * 0.4), dir > 0);
      c.stroke();
    }
    c.translate(blade.x, blade.y);
    c.rotate(angle + Math.PI);
    // A short exposure trail at mid-stroke. None at park or reversal.
    const blur = Math.sin(travel * Math.PI) * 0.011 / sweep.stroke;
    if (Math.abs(blur) > 0.001) {
      c.save();
      c.globalAlpha = 0.13;
      c.rotate(-blur);
      drawBlade(c, blade.inner, blade.outer, scale);
      c.restore();
    }
    c.globalAlpha = 1;
    drawBlade(c, blade.inner, blade.outer, scale);
    c.restore();
  }
}

// Spring arm with a joint and a pair of pressure bridges over the blade.
function drawBlade(c: Context, inner: number, outer: number, scale: number) {
  const mid = (inner + outer) * 0.5;
  const span = outer - inner;
  const line = (colour: string, width: number, ...points: number[]) => {
    c.beginPath();
    c.moveTo(points[0], points[1] * scale);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1] * scale);
    c.lineWidth = width * scale;
    c.strokeStyle = colour;
    c.stroke();
  };
  c.lineCap = "round";
  c.lineJoin = "round";
  line("rgba(12,18,22,.19)", 9, inner, 1, outer, 1);
  line("#0b0d10", 4.4, inner, 0, outer, 0);
  line("#49515a", 0.9, inner, -1, outer, -1);
  for (const side of [-1, 1]) {
    const u = span * side;
    line("#14191f", 2.9, mid, 8, mid + u * 0.23, 5, mid + u * 0.4, 1);
    line("#20262d", 2.3, mid + u * 0.23, 5, mid + u * 0.11, 1);
    line("#68717a", 0.8, mid, 7, mid + u * 0.23, 4, mid + u * 0.4, 0);
  }
  line("#101419", 10, 0, 0, mid * 0.53, 16);
  line("#191e24", 6, mid * 0.5, 16, mid, 9);
  line("#515d68", 1.4, 0, -3, mid * 0.53, 13, mid, 7);
  line("#101318", 10, mid - 6 * scale, 7, mid + 6 * scale, 7);
  line("#697987", 3, mid, 6, mid, 6.1);
}
