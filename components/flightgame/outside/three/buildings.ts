// The airport buildings and aircraft shared by the game and Home’s still:
// the terminal's pier with its glass
// storey and the hall in its middle under a curved roof, the airbridges to
// the aircraft's front doors, the control tower, the apron's floodlight
// masts and the forecourt's lamp posts, the airliners with swept wings,
// sharklets and their airlines' tails, the taxiways' signs.
//
// In the runway's axes (a along it, r right of its centreline, y up), as
// airport.ts. Each kind of thing is one mesh, its parts coloured through
// their vertices where it has no texture.
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  Vector2,
  type Texture,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { box, coloured, flat, lambert, repeat, standing } from "./shapes";
import { curtainWallTexture, serviceTexture, signAtlas, type SignKind } from "./textures";

export type Footprint = { a0: number; a1: number; r0: number; r1: number; h: number };

// ---- The terminal ----

// The pier along the apron (`t`: its footprint, the apron on its r1 side):
// a storey of service rooms, a storey of glass over it standing out a
// little toward the apron, a roof overhanging both, plant on the roof; in
// its middle the hall, taller, glass all round under a curved roof.
export function terminal(t: Footprint, roofTex: { cladding: Texture }): Group {
  const g = new Group();
  const glass = curtainWallTexture();
  const service = serviceTexture();
  const long = t.a1 - t.a0;
  const deep = t.r1 - t.r0;
  const base = 5;
  const top = t.h - 1;
  const face = (tex: Texture, across: number, tile: number, storeys = 1) => lambert("#ffffff", repeat(tex, across / tile, storeys));
  const roofMat = lambert("#9ba1a6");
  const under = lambert("#5d646a");

  // The service storey, then the glass one, 1.5 m further out on the apron's side.
  const low = face(service, long, 20);
  const lowEnd = face(service, deep, 20);
  g.add(standing(new Mesh(box(t.a0, t.a1, t.r0, t.r1, base), [lowEnd, lowEnd, roofMat, under, low, low])));
  const up = face(glass, long, 24);
  const upEnd = face(glass, deep + 1.5, 24);
  g.add(standing(new Mesh(box(t.a0, t.a1, t.r0, t.r1 + 1.5, top - base, base), [upEnd, upEnd, roofMat, under, up, up])));

  // The roof: a slab overhanging the glass, its edge a light fascia.
  const slab = coloured(box(t.a0 - 2, t.a1 + 2, t.r0 - 2, t.r1 + 4, 1.2, top), "#dfe3e6");
  // Plant on the roof, clear of the hall.
  const plant: BufferGeometry[] = [];
  const hall = { a0: (t.a0 + t.a1) / 2 - 170, a1: (t.a0 + t.a1) / 2 + 170 };
  for (let a = t.a0 + 40; a < t.a1 - 30; a += 85) {
    if (a > hall.a0 - 20 && a < hall.a1 + 10) continue;
    plant.push(coloured(box(a, a + 14, t.r0 + 8, t.r0 + 20, 2.4, top + 1.2), "#b7bcc0"));
    plant.push(coloured(box(a + 20, a + 26, t.r0 + 10, t.r0 + 16, 1.6, top + 1.2), "#8f969b"));
  }
  g.add(standing(new Mesh(mergeGeometries([slab, ...plant])!, new MeshLambertMaterial({ vertexColors: true }))));

  // The hall: glass from the ground to 20 m, deeper than the pier both
  // ways, under a barrel roof that overhangs it.
  const hr0 = t.r0 - 26;
  const hr1 = t.r1 + 6;
  const hallH = 20;
  const hallFace = face(glass, hall.a1 - hall.a0, 24, hallH / 8);
  const hallEnd = face(glass, hr1 - hr0, 24, hallH / 8);
  g.add(standing(new Mesh(box(hall.a0, hall.a1, hr0, hr1, hallH), [hallEnd, hallEnd, roofMat, under, hallFace, hallFace])));
  const span = hr1 - hr0 + 8;
  const vault = new CylinderGeometry(span / 2, span / 2, hall.a1 - hall.a0 + 10, 36, 1, false, -Math.PI / 2, Math.PI);
  vault.rotateX(-Math.PI / 2);
  vault.rotateY(Math.PI / 2);
  vault.scale(1, 9 / (span / 2), 1);
  vault.translate((hall.a0 + hall.a1) / 2, hallH, (hr0 + hr1) / 2);
  g.add(standing(new Mesh(vault, lambert("#c7cdd2", repeat(roofTex.cladding, (hall.a1 - hall.a0) / 10, 4)))));
  return g;
}

// ---- The airbridges ----

// One to each aircraft's front left door: a rotunda on its column by the
// pier's face (`face`: its r), a tunnel with a band of windows, the cab at
// the door, the drive's legs and wheels under it. The aircraft at `standR`,
// noses toward the pier (−r), as airport.ts parks them.
export function airbridges(stands: number[], standR: number, face: number): Mesh {
  const parts: BufferGeometry[] = [];
  const add = (geom: BufferGeometry, colour: string) => parts.push(coloured(geom, colour));
  const m = new Matrix4();
  for (const a of stands) {
    const rot = { a: a - 20, r: face + 6 };
    const door = { a: a - 2.6, r: standR - 13.4, y: 3.4 };
    // The fixed link from the pier and the rotunda on its column.
    add(box(rot.a - 1.3, rot.a + 1.3, face, rot.r, 3, 3.2), "#b9c0c6");
    const column = new CylinderGeometry(0.55, 0.65, 3.2, 10);
    column.translate(rot.a, 1.6, rot.r);
    add(column, "#8d949a");
    const drum = new CylinderGeometry(2.4, 2.4, 3.4, 16);
    drum.translate(rot.a, 4.6, rot.r);
    add(drum, "#aeb5bb");
    // The tunnel, from the rotunda to the cab, falling to the door.
    const cab = { a: door.a - 1.8, r: door.r };
    const da = cab.a - rot.a;
    const dr = cab.r - rot.r;
    const len = Math.hypot(da, dr) - 2.4;
    const turn = -Math.atan2(dr, da);
    const fall = Math.atan2(4.6 - 3.6, len);
    const along = (geom: BufferGeometry, y: number) => {
      geom.translate(len / 2 + 2.4, 0, 0);
      geom.applyMatrix4(m.makeRotationZ(-fall));
      geom.applyMatrix4(m.makeRotationY(turn));
      geom.translate(rot.a, y, rot.r);
      return geom;
    };
    add(along(new BoxGeometry(len, 2.8, 2.5), 4.4), "#c3c9ce");
    add(along(new BoxGeometry(len, 0.7, 2.62), 4.7), "#2c363f");
    add(along(new BoxGeometry(len, 0.18, 2.66), 5.85), "#e1e4e6");
    // The cab at the door, and the drive under the tunnel's end.
    add(box(cab.a - 1.8, cab.a + 1.6, cab.r - 1.8, cab.r + 1.8, 3.2, 2.0), "#a3abb1");
    add(box(cab.a + 1.6, cab.a + 2.1, cab.r - 1.5, cab.r + 1.5, 2.6, 2.3), "#3b4248");
    const legAt = { a: rot.a + (da * 0.78), r: rot.r + (dr * 0.78) };
    for (const s of [-1, 1]) add(box(legAt.a - 0.2, legAt.a + 0.2, legAt.r + s * 1 - 0.2, legAt.r + s * 1 + 0.2, 2.9, 0.5), "#7b8288");
    add(box(legAt.a - 1.2, legAt.a + 1.2, legAt.r - 1.5, legAt.r + 1.5, 0.8, 0), "#33373b");
  }
  return standing(new Mesh(mergeGeometries(parts)!, new MeshLambertMaterial({ vertexColors: true })));
}

// ---- The control tower ----

// A tapering shaft on a low building, the equipment storey with its band of
// windows, the cab of tinted glass leaning out, its roof and the mast.
export function controlTower(a: number, r: number): Mesh {
  const parts: BufferGeometry[] = [];
  const add = (geom: BufferGeometry, colour: string, y = 0) => {
    geom.translate(a, y, r);
    parts.push(coloured(geom, colour));
  };
  add(box(-18, 18, -16, 6, 7), "#d6d9db");
  add(box(-18.5, 18.5, -16.5, 6.5, 0.6, 7), "#eceeef");
  const shaft = new CylinderGeometry(2.7, 3.6, 40, 16);
  add(shaft, "#e2e3e1", 20);
  add(new CylinderGeometry(5.4, 4.4, 3.2, 8), "#eceeef", 41.6);
  add(new CylinderGeometry(5.5, 5.0, 1.0, 8), "#2b3640", 41.8);
  add(new CylinderGeometry(6.4, 6.4, 0.5, 8), "#dfe2e4", 43.45);
  add(new CylinderGeometry(7.5, 6.1, 5.2, 8), "#3f586a", 46.3);
  add(new CylinderGeometry(7.6, 7.6, 0.45, 8), "#e9ebec", 49.1);
  add(new CylinderGeometry(8.0, 7.4, 1.0, 8), "#f2f3f3", 49.8);
  add(new CylinderGeometry(0.16, 0.2, 8, 6), "#c9ccd0", 54.3);
  add(box(-0.1, 0.1, -1.6, 1.6, 0.12, 0), "#c9ccd0", 55.5);
  return standing(new Mesh(mergeGeometries(parts)!, new MeshLambertMaterial({ vertexColors: true })));
}

// ---- Light posts ----

// The apron's floodlight masts (`masts`, 28 m: a tapering pole, a cage and
// a bank of floodlights facing the apron, toward +r if `facing` is 1) and
// the forecourt's and the car park's lamp posts (`lamps`, 10 m).
export function lightPosts(masts: { a: number; r: number; facing: 1 | -1 }[], lamps: [number, number][]): Mesh {
  const parts: BufferGeometry[] = [];
  const add = (geom: BufferGeometry, colour: string) => parts.push(coloured(geom, colour));
  for (const { a, r, facing } of masts) {
    const pole = new CylinderGeometry(0.22, 0.42, 28, 8);
    pole.translate(a, 14, r);
    add(pole, "#a7acb0");
    const ring = new CylinderGeometry(1.5, 1.5, 0.25, 10);
    ring.translate(a, 27.2, r);
    add(ring, "#8e9499");
    add(box(a - 2.4, a + 2.4, r - 0.35 + facing * 0.5, r + 0.35 + facing * 0.5, 1.8, 27.6), "#c9cdd0");
    add(box(a - 2.2, a + 2.2, r + facing * 0.9 - 0.1, r + facing * 0.9 + 0.1, 1.5, 27.75), "#f4f1e4");
  }
  for (const [a, r] of lamps) {
    const pole = new CylinderGeometry(0.08, 0.13, 10, 6);
    pole.translate(a, 5, r);
    add(pole, "#9aa0a5");
    add(box(a - 0.2, a + 0.2, r - 1.4, r + 0.3, 0.25, 9.9), "#c5c9cc");
  }
  return standing(new Mesh(mergeGeometries(parts)!, new MeshLambertMaterial({ vertexColors: true })));
}

// ---- The airliners ----

// A flat shape (x, z) as a slab `thick` m deep, its top at y = 0.
function slab(points: [number, number][], thick: number): BufferGeometry {
  const shape = new Shape(points.map(([x, z]) => new Vector2(x, z)));
  const g = new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  g.rotateX(Math.PI / 2); // the shape's y along z, its depth down
  return g;
}

// An airliner of about the A320's size, its nose along −z, on its wheels:
// white, the fuselage with its band of windows and the cockpit's, swept
// wings with sharklets, engines on pylons, the gear; `tail` its fin
// alone, coloured by its airline (an instance's colour).
export function richAirlinerGeometry(): { body: BufferGeometry; tail: BufferGeometry } {
  const parts: BufferGeometry[] = [];
  const add = (geom: BufferGeometry, colour: string) => parts.push(coloured(geom, colour));
  const white = "#eceff1";
  const grey = "#c9ced3";
  const R = 1.98;
  const Y = 3.4;
  const fus = new CylinderGeometry(R, R, 30, 20, 1, true);
  fus.rotateX(Math.PI / 2);
  fus.translate(0, Y, 0);
  add(fus, white);
  const nose = new SphereGeometry(R, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  nose.rotateX(-Math.PI / 2);
  nose.scale(1, 1, 2.2);
  nose.translate(0, Y, -15);
  add(nose, white);
  const tailCone = new CylinderGeometry(0.35, R, 8, 20, 1, true);
  tailCone.rotateX(Math.PI / 2);
  tailCone.translate(0, Y + 0.55, 19);
  add(tailCone, white);
  // The windscreen follows the rounded nose. Keep it just outside the
  // fuselage so it also reads from ahead when a departure turns.
  const windscreen = new SphereGeometry(R + 0.045, 16, 3, 0.36, Math.PI - 0.72, 0.48, 0.61);
  windscreen.rotateX(-Math.PI / 2);
  windscreen.scale(1, 1, 2.2);
  windscreen.translate(0, Y, -15);
  add(windscreen, "#1c303e");
  // The cabin's windows and the belly fairing.
  for (const s of [-1, 1]) {
    add(box(-0.04, 0.04, -12, 13, 0.3, Y + 0.45).translate(s * 1.93, 0, 0), "#29323a");
  }
  add(box(-1.6, 1.6, -4.5, 5.5, 0.9, Y - R - 0.05), grey);
  // The wings: swept, a kink in the trailing edge, dihedral; sharklets.
  const wing = slab(
    [
      [2, -2.2],
      [17, 5.2],
      [17, 6.7],
      [6, 4.6],
      [-6, 4.6],
      [-17, 6.7],
      [-17, 5.2],
      [-2, -2.2],
    ],
    0.35,
  );
  const wp = wing.getAttribute("position");
  for (let i = 0; i < wp.count; i++) wp.setY(i, wp.getY(i) + Math.max(0, Math.abs(wp.getX(i)) - 2) * Math.tan((5 * Math.PI) / 180));
  wing.translate(0, Y - 1.05, 0);
  wing.computeVertexNormals();
  add(wing, grey);
  const tipY = Y - 1.05 + 15 * Math.tan((5 * Math.PI) / 180);
  for (const s of [-1, 1]) {
    const sharklet = new BoxGeometry(0.12, 2.3, 1.2);
    sharklet.translate(s * 17.05, tipY + 1.1, 6.2);
    add(sharklet, white);
  }
  // The engines under the wings, their intakes dark, on pylons.
  for (const x of [-5.75, 5.75]) {
    const eng = new CylinderGeometry(1.05, 0.9, 4.2, 14);
    eng.rotateX(Math.PI / 2);
    eng.translate(x, 1.55, -1.6);
    add(eng, "#b4bbc2");
    const intake = new CylinderGeometry(0.92, 0.92, 0.08, 14);
    intake.rotateX(Math.PI / 2);
    intake.translate(x, 1.55, -3.72);
    add(intake, "#2a2e33");
    add(box(x - 0.15, x + 0.15, -1.8, 1.6, 0.9, 2.2), grey);
  }
  // The gear: the nose's, the main legs and their wheels.
  const wheel = (x: number, z: number, r: number) => {
    const w = new CylinderGeometry(r, r, 0.45, 10);
    w.rotateZ(Math.PI / 2);
    w.translate(x, r, z);
    add(w, "#22262a");
  };
  add(box(-0.12, 0.12, -11.2, -10.9, 1.6, 0.4), "#9aa1a8");
  wheel(0, -11, 0.38);
  for (const x of [-3.8, 3.8]) {
    add(box(x - 0.15, x + 0.15, 2.4, 2.7, 1.9, 0.5), "#9aa1a8");
    wheel(x - 0.3, 2.55, 0.58);
    wheel(x + 0.3, 2.55, 0.58);
  }
  // The tailplane.
  const stab = slab(
    [
      [0.6, 16.6],
      [6.4, 19.8],
      [6.4, 20.9],
      [0.6, 20.1],
      [-0.6, 20.1],
      [-6.4, 20.9],
      [-6.4, 19.8],
      [-0.6, 16.6],
    ],
    0.25,
  );
  stab.translate(0, Y + 0.95, 0);
  add(stab, grey);

  // The fin, swept: the airline's.
  const shape = new Shape();
  shape.moveTo(14.2, 0);
  shape.lineTo(20.6, 0);
  shape.lineTo(22.4, 6.6);
  shape.lineTo(19.6, 6.6);
  shape.lineTo(14.2, 0);
  const tail = new ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: false });
  tail.rotateY(-Math.PI / 2); // the shape's x along z, its depth across
  tail.translate(0.18, Y + R - 0.3, 0);
  tail.deleteAttribute("uv");
  return { body: mergeGeometries(parts)!, tail };
}

// Navigation lights share the taxiing jets' transforms. These are small
// unlit surfaces so the wingtips stay visible at dusk without casting light.
export function navigationLights(count: number): InstancedMesh {
  const lamps = mergeGeometries([
    coloured(new BoxGeometry(0.55, 0.4, 0.55).translate(-17, 3.75, 5.3), "#ff351f"),
    coloured(new BoxGeometry(0.55, 0.4, 0.55).translate(17, 3.75, 5.3), "#34ff83"),
    coloured(new BoxGeometry(0.38, 0.38, 0.38).translate(0, 3.95, 23), "#fff6d8"),
  ])!;
  const lights = new InstancedMesh(lamps, new MeshBasicMaterial({ vertexColors: true }), count);
  lights.frustumCulled = false;
  return standing(lights);
}

// The airlines' colours on the tails.
export const TAILS = ["#1f4e8c", "#c8102e", "#0b6e4f", "#f2a900", "#1d1d6b", "#7a1f5c", "#2a2a2a"];

// Airliners placed by `at` (each a matrix), the tails coloured in turn.
export function airliners(at: Matrix4[], body: BufferGeometry, tail: BufferGeometry, tints: string[]): InstancedMesh[] {
  const bodies = new InstancedMesh(body, new MeshLambertMaterial({ vertexColors: true }), at.length);
  const tails = new InstancedMesh(tail, new MeshLambertMaterial({ color: 0xffffff }), at.length);
  // A low-cost contact shadow on the pavement, sharing the jet's transform.
  const plan = flat([
    [[-2, -14], [0, -19], [2, -14], [2, 15], [0, 21], [-2, 15]],
    [[-17, 5], [-2, -2], [2, -2], [17, 5], [17, 7], [-17, 7]],
    [[-6, 20], [0, 16], [6, 20]],
  ]);
  plan.translate(0, 0.08, 0);
  const shadows = new InstancedMesh(plan, new MeshBasicMaterial({ color: 0x141820, transparent: true, opacity: 0.27, depthWrite: false }), at.length);
  const c = new Color();
  at.forEach((m, i) => {
    shadows.setMatrixAt(i, m);
    bodies.setMatrixAt(i, m);
    bodies.setColorAt(i, c.set(1, 1, 1));
    tails.setMatrixAt(i, m);
    tails.setColorAt(i, c.set(tints[i % tints.length]));
  });
  bodies.frustumCulled = false;
  tails.frustumCulled = false;
  shadows.frustumCulled = false;
  return [standing(bodies), standing(tails), standing(shadows)];
}

// ---- The taxiways' signs ----

// A sign by a taxiway: its face toward −r (an aircraft coming toward the
// runway from the terminal's side sees it), 1 m high on two legs, its
// width by its text.
export type Sign = { a: number; r: number; text: string; kind: SignKind };

export function signs(list: Sign[]): Mesh[] {
  const { texture, rects } = signAtlas(list);
  const faces: BufferGeometry[] = [];
  const frames: BufferGeometry[] = [];
  list.forEach((s, i) => {
    const w = 0.55 * s.text.length + 0.7;
    const y0 = 0.35;
    frames.push(coloured(box(s.a - w / 2 - 0.05, s.a + w / 2 + 0.05, s.r, s.r + 0.3, 1.1, y0), "#2b2b2b"));
    for (const d of [-w / 3, w / 3]) frames.push(coloured(box(s.a + d - 0.05, s.a + d + 0.05, s.r + 0.1, s.r + 0.2, y0), "#8a8f93"));
    const face = new PlaneGeometry(w, 1);
    const [u0, v0, u1, v1] = rects[i];
    const uv = face.getAttribute("uv");
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) ? u1 : u0, uv.getY(k) ? v1 : v0);
    face.rotateY(Math.PI); // facing −r
    face.translate(s.a, y0 + 0.55, s.r - 0.01);
    faces.push(face);
  });
  return [
    standing(new Mesh(mergeGeometries(frames)!, new MeshLambertMaterial({ vertexColors: true }))),
    standing(new Mesh(mergeGeometries(faces)!, new MeshLambertMaterial({ map: texture, emissive: new Color("#202020") }))),
  ];
}
