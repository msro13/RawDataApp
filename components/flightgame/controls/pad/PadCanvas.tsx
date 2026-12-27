"use dom";
// The controller in 3D with a label on each control that does something (27
// Dec 2026, the user; the model theirs, scripts/controller/bake.mjs). What
// is pressed on the real one moves here and lights up, its label with it.
// It turns as `turn` has it, the lines keeping to their controls.
// Drawn only while something moves. WebGL 2 everywhere: it is a small scene.
import type { DOMProps } from "expo/dom";
import React, { useEffect, useRef, useState } from "react";
import {
  Box3, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, OrthographicCamera, PlaneGeometry, Quaternion, Scene, SRGBColorSpace, Vector3, WebGPURenderer,
} from "three/webgpu";

import { LOOKS } from "../../theme";
import { PAD_PARTS } from "./pad.data";
import {
  AT_REST, ease, fitted, inUse, keyOf, type Keys, lineHeight, lineStart, padLayout, type PadLabel, type PadLive, STICK_PIVOT, STICK_PRESS, STICK_TILT, travelOf,
  type Turn, TURN_CENTRE, turnToward, VIEW_TILT, wordLines,
} from "./padModel";

type PartName = keyof typeof PAD_PARTS;

// Its colours: white plates on black, as the model's.
const LOOK: Record<string, { color: string; roughness: number }> = {
  plates: { color: "#cbcdd4", roughness: 0.6 },
  body: { color: "#26262b", roughness: 0.6 },
  rings: { color: "#1b1b1f", roughness: 0.45 },
  wells: { color: "#0a0a0c", roughness: 0.9 },
  socket: { color: "#050506", roughness: 0.9 },
  light: { color: "#33363c", roughness: 0.4 },
  left: { color: "#3a3a41", roughness: 0.8 },
  right: { color: "#3a3a41", roughness: 0.8 },
  b17: { color: "#d3d5dc", roughness: 0.55 },
  b16: { color: "#4a4b53", roughness: 0.4 },
};
const TRIGGER = { color: "#47484f", roughness: 0.5 };
const BUTTON = { color: "#eceef3", roughness: 0.35 };
const lookOf = (name: string) => LOOK[name] ?? (/^b[4-7]$/.test(name) ? TRIGGER : BUTTON);

function bytes(text: string): ArrayBuffer {
  const raw = atob(text);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out.buffer;
}

function geometry(name: PartName, pivot: readonly [number, number, number]): BufferGeometry {
  const { p, n, i } = PAD_PARTS[name];
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(Float32Array.from(new Int16Array(bytes(p)), (v) => v / 100), 3));
  g.setAttribute("normal", new BufferAttribute(Float32Array.from(new Int8Array(bytes(n)), (v) => v / 127), 3));
  g.setIndex(new BufferAttribute(new Uint16Array(bytes(i)), 1));
  return g.translate(-pivot[0], -pivot[1], -pivot[2]);
}

// The mark on a face button's top: drawn, as no font has the four alike.
function mark(keys: Keys, button: number): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.strokeStyle = g.fillStyle = "#3a3d45";
  g.lineWidth = 11;
  g.lineJoin = g.lineCap = "round";
  if (keys === "xbox") {
    g.font = "700 92px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(keyOf(keys, button), 64, 70);
  } else {
    g.beginPath();
    if (button === 0) { g.moveTo(34, 34); g.lineTo(94, 94); g.moveTo(94, 34); g.lineTo(34, 94); }
    else if (button === 1) g.arc(64, 64, 35, 0, 7);
    else if (button === 2) g.rect(33, 33, 62, 62);
    else { g.moveTo(64, 26); g.lineTo(101, 90); g.lineTo(27, 90); g.closePath(); }
    g.stroke();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
const TOPS = [[42.7, -5.7], [52.4, -15.7], [33.3, -15.7], [42.7, -25.4]] as const; // the face buttons' middles

const CENTRE = new Vector3(...TURN_CENTRE);
const ACROSS = new Vector3(1, 0, 0);
const UPRIGHT = new Vector3(0, -Math.sin(VIEW_TILT), -Math.cos(VIEW_TILT)); // as seen

type Moving = { at: number; to: number; lit: { material: MeshStandardMaterial; from: Color } | null; move: (at: number) => void };

class PadScene {
  readonly scene = new Scene();
  private model = new Group();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 1, 1000);
  private key = new DirectionalLight("#fff7ee");
  private rim = new DirectionalLight("#a9c8ff");
  private fill = new HemisphereLight("#eaf0ff", "#50525c");
  private moving = new Map<string, Moving>();
  private marks: MeshBasicMaterial[] = [];
  private bar: MeshStandardMaterial;
  private keys: Keys | null = null;
  private at: Turn = AT_REST;
  private to: Turn & { held: boolean } = { ...AT_REST, held: false };
  private frame = 0;
  private last = 0;
  private gone = false;

  constructor(private renderer: WebGPURenderer, private fail: () => void, private turned: (at: Turn) => void) {
    this.camera.position.set(0, 300 * Math.cos(VIEW_TILT), -300 * Math.sin(VIEW_TILT));
    this.camera.up.set(0, 0, -1);
    this.camera.lookAt(0, 0, 0);
    this.key.position.set(-60, 160, -90);
    this.rim.position.set(90, 60, 120);
    this.scene.add(this.key, this.rim, this.fill, this.model);
    const parts = {} as Record<PartName, { group: Group; material: MeshStandardMaterial }>;
    for (const name of Object.keys(PAD_PARTS) as PartName[]) {
      const button = /^b\d+$/.test(name) ? Number(name.slice(1)) : null;
      const pivot = name === "left" || name === "right" ? STICK_PIVOT[name] : (button !== null && travelOf(button).pivot) || ([0, 0, 0] as const);
      const material = new MeshStandardMaterial(lookOf(name));
      const group = new Group();
      group.position.set(pivot[0], pivot[1], pivot[2]);
      group.add(new Mesh(geometry(name, pivot), material));
      this.model.add(group);
      parts[name] = { group, material };
      if (button === null) continue;
      const { by, turn = 0 } = travelOf(button);
      this.moving.set(name, {
        at: 0, to: 0, lit: { material, from: material.color.clone() },
        move: (at) => {
          group.position.set(pivot[0] + by[0] * at, pivot[1] + by[1] * at, pivot[2] + by[2] * at);
          group.rotation.x = turn * at;
        },
      });
    }
    this.bar = parts.light.material;
    TOPS.forEach(([x, z], button) => {
      const material = new MeshBasicMaterial({ transparent: true });
      const top = new Mesh(new PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2).translate(x, 0, z), material);
      const { group } = parts[`b${button}` as PartName];
      top.position.y = new Box3().setFromObject(group).max.y + 0.05;
      group.add(top);
      this.marks.push(material);
    });
    // A stick: over to the side, toward the player and back, and pressed.
    for (const [side, first, press] of [["left", 0, 10], ["right", 2, 11]] as const) {
      const { group, material } = parts[side];
      const y = STICK_PIVOT[side][1];
      const still = { at: 0, to: 0, lit: null };
      this.moving.set(`a${first}`, { ...still, move: (at) => { group.rotation.z = -at * STICK_TILT; } });
      this.moving.set(`a${first + 1}`, { ...still, move: (at) => { group.rotation.x = at * STICK_TILT; } });
      this.moving.set(`b${press}`, { ...still, move: (at) => { group.position.y = y - at * STICK_PRESS; } });
      this.moving.set(side, { ...still, lit: { material, from: material.color.clone() }, move: () => {} });
    }
  }

  // `cy`: the page's place for the model's origin, px from the top.
  size(width: number, height: number, scale: number, cy: number) {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    const c = this.camera;
    c.right = width / 2 / scale;
    c.left = -c.right;
    c.top = cy / scale;
    c.bottom = -(height - cy) / scale;
    c.updateProjectionMatrix();
    this.wake();
  }

  // Paired: its light bar on, as the real one's.
  dress(keys: Keys, paired: boolean) {
    if (keys !== this.keys) {
      this.keys = keys;
      this.marks.forEach((m, button) => {
        m.map?.dispose();
        m.map = mark(keys, button);
        m.needsUpdate = true;
      });
    }
    this.bar.emissive.set(paired ? "#2f8bff" : "#000000");
    this.bar.emissiveIntensity = 1.6;
    const light = paired ? 1 : 0.42;
    this.key.intensity = 1.9 * light;
    this.rim.intensity = 1.6 * light;
    this.fill.intensity = 1.15 * light;
    this.wake();
  }

  show(live: PadLive) {
    for (const [name, m] of this.moving) {
      if (name[0] === "a") m.to = live.sticks[Number(name[1])];
      else if (name === "left" || name === "right") m.to = inUse(live, name) ? 1 : 0;
      else m.to = live.pressed.includes(Number(name.slice(1))) ? 1 : 0;
    }
    this.wake();
  }

  // `at once`: a 3D view made again starts where the last one was.
  turn(to: Turn & { held: boolean }, atOnce = false) {
    this.to = to;
    if (atOnce) this.face({ yaw: to.yaw, pitch: to.pitch });
    this.wake();
  }
  private face(at: Turn) {
    this.at = at;
    const q = new Quaternion().setFromAxisAngle(ACROSS, at.pitch).multiply(new Quaternion().setFromAxisAngle(UPRIGHT, at.yaw));
    this.model.quaternion.copy(q);
    this.model.scale.setScalar(fitted(at));
    this.model.position.copy(CENTRE).sub(CENTRE.clone().multiplyScalar(this.model.scale.x).applyQuaternion(q));
    this.turned(at);
  }

  private wake() {
    if (this.frame || this.gone) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.draw);
  }
  private draw = (now: number) => {
    const dt = Math.min(64, Math.max(8, now - this.last));
    this.last = now;
    let more = false;
    for (const m of this.moving.values()) {
      if (m.at === m.to) continue;
      // A stick goes both ways: eased by how far over it is.
      m.at = m.to < 0 || (m.to === 0 && m.at < 0) ? -ease(-m.at, -m.to, dt) : ease(m.at, m.to, dt);
      m.move(m.at);
      if (m.lit) {
        // Its own colour turns, so that a white part shows it too, and glows.
        m.lit.material.color.lerpColors(m.lit.from, LIT, m.at);
        m.lit.material.emissive.copy(LIT).multiplyScalar(m.at * 0.25);
      }
      more ||= m.at !== m.to;
    }
    if (this.at.yaw !== this.to.yaw || this.at.pitch !== this.to.pitch) {
      const { held, yaw, pitch } = this.to;
      this.face(turnToward(this.at, { yaw, pitch }, held, dt));
      more ||= this.at.yaw !== yaw || this.at.pitch !== pitch;
    }
    try {
      this.renderer.render(this.scene, this.camera);
    } catch {
      this.dispose();
      return this.fail();
    }
    this.frame = more ? requestAnimationFrame(this.draw) : 0;
  };

  dispose() {
    this.gone = true;
    cancelAnimationFrame(this.frame);
    this.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      o.material.map?.dispose();
      o.material.dispose();
    });
  }
}
const LIT = new Color(LOOKS.dark.INK.sky);

export default function PadCanvas({ width, labels, keys, live, paired, turn, scheme, onReady, onFailed }: {
  width: number;
  labels: PadLabel[];
  keys: Keys;
  live: PadLive;
  paired: boolean;
  turn: Turn & { held: boolean }; // where to turn it, a finger on it or not
  scheme: keyof typeof LOOKS; // the page it stands on
  onReady: () => Promise<void>;
  onFailed: () => Promise<void>; // no 3D here: the page's lists say it all
  dom?: DOMProps;
}) {
  const { INK } = LOOKS[scheme];
  // The lines run over the page and the controller, black and white itself:
  // each has a rim of the other, the page's colour.
  const [ink, rim] = scheme === "light" ? ["#000", "#fff"] : ["#fff", "#000"];
  const rimOpacity = scheme === "light" ? 0.8 : 0.55;
  const halo = Array<string>(4).fill(`0 0 3px ${INK.bg}`).join(", ");
  const canvas = useRef<HTMLCanvasElement>(null);
  const pad = useRef<PadScene | null>(null);
  const [faced, setFaced] = useState<Turn>(turn); // as drawn, on its way to `turn`
  const layout = padLayout(width, labels);
  const { height, scale, cy, font } = layout;
  const latest = useRef({ width, height, scale, cy, keys, live, paired, turn, onReady, onFailed });
  useEffect(() => { latest.current = { width, height, scale, cy, keys, live, paired, turn, onReady, onFailed }; });

  useEffect(() => {
    let gone = false;
    const fail = () => { if (!gone) void latest.current.onFailed(); };
    const renderer = new WebGPURenderer({ canvas: canvas.current!, alpha: true, antialias: true, powerPreference: "low-power", forceWebGL: true });
    renderer.init().then(() => {
      if (gone) return renderer.dispose();
      renderer.onDeviceLost = fail;
      renderer.setClearColor(0, 0);
      const p = (pad.current = new PadScene(renderer, fail, setFaced));
      const now = latest.current;
      p.size(now.width, now.height, now.scale, now.cy);
      p.dress(now.keys, now.paired);
      p.show(now.live);
      p.turn(now.turn, true);
      requestAnimationFrame(() => { if (!gone) void latest.current.onReady(); });
    }).catch(fail);
    return () => {
      gone = true;
      pad.current?.dispose();
      pad.current = null;
      if (renderer.hasInitialized()) renderer.dispose();
    };
  }, []);
  useEffect(() => { pad.current?.size(width, height, scale, cy); }, [width, height, scale, cy]);
  useEffect(() => { pad.current?.dress(keys, paired); }, [keys, paired]);
  useEffect(() => { pad.current?.show(live); }, [live]);
  useEffect(() => { pad.current?.turn(turn); }, [turn]);

  return (
    <div style={{ position: "relative", width, height, margin: "0 auto", overflow: "hidden", pointerEvents: "none", userSelect: "none", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <canvas ref={canvas} aria-hidden style={{ position: "absolute", inset: 0, width, height }} />
      <svg aria-hidden width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        {layout.labels.map(({ part, line }) => {
          const on = inUse(live, part);
          const { x, y, shown } = lineStart(layout, part, faced);
          const points = [[x, y], ...line.slice(1)].map((p) => p.join(",")).join(" ");
          return (
            <g key={part} opacity={shown} fill="none" strokeLinejoin="round" strokeLinecap="round">
              <polyline points={points} stroke={rim} strokeOpacity={rimOpacity} strokeWidth={3.5} />
              <circle cx={x} cy={y} r={3.5} fill={rim} fillOpacity={rimOpacity} />
              <polyline points={points} stroke={on ? INK.sky : ink} strokeWidth={on ? 2 : 1.25} />
              <circle cx={x} cy={y} r={2.25} fill={on ? INK.sky : ink} />
            </g>
          );
        })}
      </svg>
      {layout.labels.map(({ part, key, text, press, x, y, align }) => {
        const on = inUse(live, part);
        const stick = typeof part !== "number";
        const small = { color: on ? INK.sky : INK.text2, fontWeight: 500 };
        return (
          <div key={part} style={{
            position: "absolute", left: align === "right" ? undefined : x, right: align === "right" ? width - x : undefined, top: y - font * 0.7,
            transform: align === "center" ? "translateX(-50%)" : undefined, textAlign: align, whiteSpace: "nowrap",
            fontSize: font, lineHeight: `${lineHeight(font)}px`, fontWeight: 600, color: on ? INK.sky : INK.text,
            textShadow: halo, // read over the controller turned under it
          }}>
            {stick
              ? wordLines({ part, key, text, press }).map((words) => (
                <div key={words} style={words === key || words === "Press" ? small : undefined}>{words}</div>
              ))
              : <><span style={small}>{key}</span> {text}</>}
          </div>
        );
      })}
    </div>
  );
}
