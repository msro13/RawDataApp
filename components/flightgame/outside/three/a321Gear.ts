// Replay landing gear. Each wheel pair shares an axle, a single rubber
// mesh and one spinning metal mesh. Dimensions below are metres at the
// mains. The nose wheels use a smaller copy of the same cross sections.
import {
  BoxGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Texture,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { noseWheelHeight } from "@/sim/aircraft/gear";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { ReplayFrame, ReplayTrack } from "@/sim/game/replay";

import { coloured, standing } from "./shapes";

const GEAR = A320CEO_CFM56.landingGear!;
const RADIUS = 0.58;
const OFFSET = 0.255; // wheel centre from the middle of the pair
const NOSE_SCALE = 0.68;
const NOSE_Z = -15.64; // under the A321's nose gear bay
const D2R = Math.PI / 180;

// Revolve from the brake side to the outside of the wheel. Put a darker
// colour in the grooves, behind the rim and down in the hub recess.
type Ring = [radius: number, alongAxle: number, colour: string];
function wheelPair(rings: Ring[], details: BufferGeometry[] = []) {
  const g = new LatheGeometry(rings.map(([r, x]) => new Vector2(r, x)), 32).rotateZ(-Math.PI / 2);
  const colours = rings.map(([, , colour]) => new Color(colour).toArray());
  const rgb = Array.from({ length: g.getAttribute("position").count }, (_, i) => colours[i % rings.length]);
  g.setAttribute("color", new Float32BufferAttribute(rgb.flat(), 3));
  g.deleteAttribute("uv");
  const wheel = details.length ? mergeGeometries([g.toNonIndexed(), ...details]) : g;
  wheel.translate(OFFSET, 0, 0);
  return mergeGeometries([wheel, wheel.clone().rotateY(Math.PI)]);
}

function tyres() {
  const wall = "#23252a";
  const tread = "#33353a";
  const groove = "#090b0e";
  const shoulder: Ring[] = [
    [0.255, 0.132, groove], [0.295, 0.156, wall], [0.32, 0.162, "#14151a"],
    [0.342, 0.171, wall], [0.358, 0.174, "#303238"], [0.365, 0.172, "#17191e"],
    [0.438, 0.181, wall], [0.46, 0.18, "#292b31"], [0.467, 0.178, "#16181e"],
    [0.475, 0.177, "#33363b"], [0.494, 0.172, "#292b30"],
    [0.546, 0.15, wall], [0.571, 0.121, tread], [RADIUS, 0.092, tread],
    [RADIUS, 0.077, tread], [0.563, 0.068, groove], [RADIUS, 0.059, tread],
    [RADIUS, 0.009, tread],
  ];
  const inner = shoulder.map(([r, x, c]): Ring => [r, -x, c]);
  const g = wheelPair([...inner, [0.563, 0, groove], ...shoulder.reverse()]);

  // The first tyreM of the simulated suspension travel is the tyre's.
  // Flatten just the footprint and let the sidewalls bulge there.
  const flat = g.getAttribute("position").clone();
  for (let i = 0; i < flat.count; i++) {
    const x = flat.getX(i);
    const y = flat.getY(i);
    const bulge = Math.max(0, (-y - 0.4) / (RADIUS - 0.4));
    flat.setX(i, x + (x - Math.sign(x) * OFFSET) * bulge * 0.16);
    flat.setY(i, Math.max(y, -RADIUS + GEAR.strut.tyreM));
  }
  g.morphAttributes.position = [flat];
  return g;
}

function hubs() {
  const steel = "#aab0b6";
  const recess = "#484e55";
  const details: BufferGeometry[] = [];
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    const vent = new CircleGeometry(0.033, 10).rotateY(Math.PI / 2);
    details.push(coloured(vent.translate(0.112, 0.188 * Math.sin(a), 0.188 * Math.cos(a)), "#10131a"));
    const bolt = new CylinderGeometry(0.014, 0.014, 0.023, 6).rotateZ(Math.PI / 2);
    details.push(coloured(bolt.translate(0.143, 0.122 * Math.sin(a), 0.122 * Math.cos(a)), "#e2e5e8"));
  }
  return wheelPair([
    [0, -0.162, recess], [0.24, -0.162, recess], [0.27, -0.135, recess],
    [0.275, 0.146, steel], [0.267, 0.158, "#e6e9ec"], [0.244, 0.158, steel],
    [0.233, 0.11, recess], [0.218, 0.11, steel], [0.15, 0.11, "#767e86"],
    [0.14, 0.138, steel], [0.1, 0.138, recess], [0.086, 0.18, steel],
    [0.07, 0.19, "#bcc5cb"], [0, 0.19, recess],
  ], details);
}

const STRUT = "#879099";
const JOINT = "#414752";
const CHROME = "#e3ebf4";
type Point = [number, number, number];
function rod(a: Point, b: Point, r: number, colour: string) {
  const start = new Vector3(...a);
  const end = new Vector3(...b);
  const axis = end.clone().sub(start);
  const g = new CylinderGeometry(r, r, axis.length(), 12);
  const mid = start.lerp(end, 0.5);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis.normalize()));
  return coloured(g.translate(mid.x, mid.y, mid.z), colour);
}

// Axle, sliding piston, collars and torque links, relative to the axle.
function lowerLeg() {
  return mergeGeometries([
    rod([-0.28, 0, 0], [0.28, 0, 0], 0.125, JOINT),
    rod([0, 0, 0], [0, 1.48, 0], 0.096, CHROME),
    rod([0, 0, 0], [0, 0.34, 0], 0.131, STRUT),
    rod([0, 0.32, 0], [0, 0.39, 0], 0.151, JOINT),
    rod([-0.105, 0.25, 0], [-0.105, 1, -0.116], 0.024, JOINT),
    rod([0.105, 0.25, 0], [0.105, 1, -0.116], 0.024, JOINT),
    rod([0, 0.35, 0], [0, 0.61, 0.28], 0.052, STRUT),
    rod([0, 0.61, 0.28], [0, 0.99, 0], 0.052, STRUT),
    rod([-0.105, 0.61, 0.28], [0.105, 0.61, 0.28], 0.061, JOINT),
  ]);
}

function upperLeg(side: number) {
  const nose = side === 0;
  const pieces = [
    rod([0, 0.91, 0], [0, 2.67, 0], 0.158, STRUT),
    rod([0, 0.86, 0], [0, 0.97, 0], 0.18, JOINT),
    rod([0, 0.97, 0], [0, 1.01, 0], 0.185, CHROME),
    rod([0, 1.36, 0], [0, 1.45, 0], 0.19, JOINT),
    rod([0.16, 0.95, 0], [0.16, 1.93, 0], 0.032, JOINT),
    rod([-0.16, 0.95, 0], [-0.16, 1.93, 0], 0.032, JOINT),
    rod([0, 1.4, 0], [-side * 1.6, 2.28, nose ? -1.2 : 0], 0.078, STRUT),
  ];
  if (nose) {
    for (const s of [-1, 1]) {
      pieces.push(
        coloured(new BoxGeometry(0.065, 0.72, 1.54).translate(s * 0.72, 1.83, -0.65), "#d5dce4"),
        coloured(new BoxGeometry(0.07, 0.064, 1.54).translate(s * 0.72, 1.48, -0.65), STRUT),
        rod([s * 0.21, 1.2, 0], [s * 0.21, 1.2, -0.28], 0.134, JOINT),
        rod([s * 0.21, 1.2, -0.28], [s * 0.21, 1.2, -0.32], 0.11, CHROME),
      );
    }
  }
  return mergeGeometries(pieces);
}

// Measured from each axle's first contact, so scrubbing or playing again
// gives the same wheel angle. Ease into rolling over the first few metres.
function roll(f: ReplayFrame, touch: ReplayFrame | undefined) {
  if (!touch || f.t <= touch.t) return 0;
  const d = Math.hypot(f.n - touch.n, f.e - touch.e);
  return -(d < 4 ? d * d / 8 : d - 2) / RADIUS;
}

type WheelPair = { axle: Group; rubber: Mesh; hub: Mesh; radius: number };

export class ReplayGear {
  readonly object = new Group();
  readonly mains: WheelPair[];
  readonly nose: WheelPair;
  private mainTouch?: ReplayFrame;
  private noseTouch?: ReplayFrame;

  constructor(envMap: Texture, track: ReplayTrack) {
    this.mainTouch = track.frames.find((f) => f.wheels);
    this.noseTouch = track.frames.find((f) => f.wheels && noseWheelHeight(GEAR, f.h, f.pitch * D2R, f.bank * D2R) < 0.015);
    const rubberMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.72, envMap, envMapIntensity: 0.24 });
    const metal = new MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.65, envMap, envMapIntensity: 1.35 });
    const tyre = tyres();
    const rim = hubs();
    const piston = lowerLeg();
    const pair = (s: number): WheelPair => {
      const mount = new Group();
      const scale = s ? 1 : NOSE_SCALE;
      mount.scale.setScalar(scale);
      mount.position.set(s * GEAR.main.halfTrackM, RADIUS * scale - (s ? GEAR.main : GEAR.nose).belowM, s ? GEAR.main.aftM : NOSE_Z);
      const axle = new Group();
      const rubber = standing(new Mesh(tyre, rubberMat));
      const hub = standing(new Mesh(rim, metal));
      axle.add(rubber, hub, standing(new Mesh(piston, metal)));
      mount.add(axle, standing(new Mesh(upperLeg(s), metal)));
      if (!s) {
        // The two forward-facing lenses on the nose strut.
        const lenses = [-1, 1].map((side) => new CircleGeometry(0.098, 12).rotateY(Math.PI).translate(side * 0.21, 1.2, -0.323));
        mount.add(standing(new Mesh(mergeGeometries(lenses), new MeshBasicMaterial({ color: "#fff8d9" }))));
      }
      this.object.add(mount);
      return { axle, rubber, hub, radius: RADIUS * scale };
    };
    this.mains = [pair(-1), pair(1)];
    this.nose = pair(0);
  }

  set(f: ReplayFrame) {
    this.object.visible = f.gear > 0.5;
    const flex = Math.min(f.strut, GEAR.strut.tyreM);
    const angle = roll(f, this.mainTouch);
    for (const { axle, rubber, hub } of this.mains) {
      axle.position.y = f.strut - flex;
      rubber.morphTargetInfluences![0] = flex / GEAR.strut.tyreM;
      hub.rotation.x = angle;
    }
    this.nose.hub.rotation.x = roll(f, this.noseTouch) / NOSE_SCALE;
  }
}
