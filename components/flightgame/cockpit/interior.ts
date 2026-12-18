import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight,
  InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Scene,
  SRGBColorSpace, type BufferGeometry,
} from "three";
import { annunciators, engines, guidance, keyPanel, label, navigation, primary, selectors, type Readings } from "./instruments";

// Metres relative to the captain's eye. The first officer sits 1.2 m
// to the right. Repeated pieces are batched by shape into two draw calls;
// the screens and the thrust levers move with the flight: `show` repaints
// them from the latest readings.
export function interior(data: Readings) {
  const cabin = new Scene();
  const day = new DirectionalLight(0xfff0d9, 2.1);
  day.position.set(-2, 4, 1);
  cabin.add(day, new HemisphereLight(0xdceeff, 0x8795ad, 1.65));
  const steel = 0x586f83, trim = 0x344452, edge = 0x1e2a35, black = 0x10161d, silver = 0xc4ced3;
  const cube = new BoxGeometry();
  const round = new CylinderGeometry(1, 1, 1, 20);
  const surfaces = new MeshStandardMaterial({ roughness: 0.72 });
  const pieces = new Map<BufferGeometry, Object3D[]>();
  const panels: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  const live: { pen: CanvasRenderingContext2D; map: CanvasTexture; paint: typeof primary }[] = [];

  function part(parent: Object3D, geo: BufferGeometry, color: number, x: number, y: number, z: number, w: number, h: number, depth: number) {
    const o = new Object3D();
    o.position.set(x, y, z);
    o.scale.set(w, h, depth);
    o.userData.color = color;
    parent.add(o);
    if (!pieces.has(geo)) pieces.set(geo, []);
    pieces.get(geo)!.push(o);
    return o;
  }
  function box(p: Object3D, color: number, x: number, y: number, z: number, w: number, h: number, depth: number) {
    return part(p, cube, color, x, y, z, w, h, depth);
  }
  function knob(p: Object3D, x: number, y: number, z: number, r: number, color = silver) {
    part(p, round, edge, x, y, z, r * 1.22, r * 0.5, r * 1.22).rotation.x = Math.PI / 2;
    part(p, round, color, x, y, z + r * 0.63, r, r, r).rotation.x = Math.PI / 2;
    box(p, black, x, y + r * 0.57, z + r * 1.15, r * 0.16, r * 0.7, 0.002);
  }
  function screen(p: Object3D, x: number, y: number, z: number, w: number, h: number, paint: typeof primary, moving = true) {
    const canvas = document.createElement("canvas");
    canvas.width = w === h ? 512 : 1024;
    canvas.height = w === h ? 512 : 192;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#050b11";
    c.fillRect(0, 0, canvas.width, canvas.height);
    paint(c, data);
    const map = new CanvasTexture(canvas);
    if (moving) live.push({ pen: c, map, paint });
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    const face = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map }));
    face.position.set(x, y, z);
    panels.push(face);
    p.add(face);
  }

  // Windshield, side windows, lining and floor.
  const shell = new Group();
  cabin.add(shell);
  shell.position.y = -0.07; // eye clearance over the glareshield
  box(shell, trim, 0.6, -0.65, -1.14, 2.58, 1.08, 0.25);
  box(shell, edge, 0.6, -1.21, 0, 2.6, 0.08, 2.5);
  box(shell, steel, 0.6, 0.59, 0, 2.6, 0.13, 2.2);
  box(shell, trim, 0.6, 0.48, -0.86, 2.6, 0.16, 0.29);
  for (const x of [-0.66, 0.6, 1.86]) {
    box(shell, black, x, 0.16, -0.94, 0.095, 0.82, 0.15).rotation.x = 0.47;
    box(shell, trim, x, 0.16, -0.915, 0.078, 0.82, 0.15).rotation.x = 0.47;
  }
  for (const x of [-0.69, 1.89]) {
    box(shell, steel, x, -0.68, 0, 0.13, 1.08, 2.4);
    box(shell, trim, x, -0.16, 0, 0.16, 0.07, 2.4);
    box(shell, trim, x, 0.47, 0, 0.15, 0.14, 2.4);
    box(shell, trim, x, 0.16, -0.38, 0.1, 0.71, 0.065).rotation.x = -0.31;
    box(shell, trim, x, 0.16, 0.52, 0.15, 0.71, 0.4);
  }

  // Sloping main instrument panel, raised bezels, corner fasteners.
  const panel = new Group();
  panel.position.set(0, -0.48, -0.85);
  panel.rotation.x = -0.19;
  shell.add(panel);
  box(panel, steel, 0.6, -0.07, -0.075, 2.47, 0.61, 0.15);
  box(panel, trim, 0.6, -0.34, 0.005, 2.47, 0.075, 0.04);
  function display(x: number, y: number, size: number, paint: typeof primary) {
    box(panel, trim, x, y, 0.008, size + 0.036, size + 0.036, 0.018);
    box(panel, black, x, y, 0.019, size + 0.022, size + 0.022, 0.018);
    screen(panel, x, y, 0.029, size, size, paint);
    for (const u of [-1, 1]) for (const v of [-1, 1]) {
      part(panel, round, steel, x + u * (size / 2 + 0.005), y + v * (size / 2 + 0.005), 0.029, 0.003, 0.002, 0.003).rotation.x = Math.PI / 2;
    }
  }
  display(0.6, 0.057, 0.213, engines);
  display(0.6, -0.195, 0.213, (c, d) => {
    label(c, "WHEEL", 256, 65, 36);
    for (const [x, y] of [[256, 137], [133, 315], [379, 315]]) {
      label(c, d.panel.gearPos > 0.99 ? "▽" : "—", x, y, 75, "#50ff9f");
      for (const side of [-1, 1]) c.strokeRect(x + side * 31 - 13, y + 38, 26, 52);
    }
  });
  for (const sign of [-1, 1]) {
    const seat = 0.6 + sign * 0.6;
    display(seat + sign * 0.093, 0, 0.27, primary);
    display(seat - sign * 0.222, 0, 0.27, navigation);
    for (const x of [-0.11, 0.11]) {
      box(shell, edge, seat + x, -1.04, -0.78, 0.145, 0.19, 0.05).rotation.x = -0.38;
      box(shell, trim, seat + x, -1.12, -0.76, 0.155, 0.03, 0.09);
    }
    const side = seat + sign * 0.46;
    box(panel, trim, side, 0, 0.016, 0.22, 0.3, 0.035);
    for (let i = 0; i < 3; i++) knob(panel, side + (i - 1) * 0.056, -0.08, 0.038, 0.018);
    for (let i = 0; i < 10; i++) box(panel, black, side, i * 0.012, 0.035, 0.16, 0.006, 0.005);
    box(shell, steel, side, -0.72, -0.21, 0.33, 0.5, 0.95);
    box(shell, trim, side, -0.465, -0.23, 0.26, 0.035, 0.33);
    part(shell, round, black, side, -0.45, -0.23, 0.087, 0.04, 0.087);
    part(shell, round, edge, side, -0.36, -0.23, 0.032, 0.17, 0.032).rotation.x = -0.18;
    box(shell, black, side, -0.28, -0.245, 0.079, 0.063, 0.07);
    knob(shell, side, -0.28, -0.207, 0.014, 0xc93931);
  }

  // Glareshield, FCU, EFIS selectors and annunciators.
  box(shell, edge, 0.6, -0.205, -0.915, 2.33, 0.148, 0.36);
  box(shell, black, 0.6, -0.132, -0.903, 2.36, 0.035, 0.42);
  box(shell, steel, 0.6, -0.212, -0.735, 1.68, 0.12, 0.018);
  screen(shell, 0.6, -0.212, -0.725, 0.64, 0.12, guidance);
  for (let i = 0; i < 4; i++) knob(shell, 0.36 + i * 0.16, -0.238, -0.72, 0.021);
  for (const sign of [-1, 1]) {
    const x = 0.6 + sign * 0.589;
    screen(shell, x, -0.212, -0.725, 0.355, 0.12, selectors, false);
    for (let i = -1; i <= 1; i++) knob(shell, x + i * 0.11, -0.243, -0.721, 0.023, i ? silver : edge);

    const warn = 0.6 + sign * 0.965;
    box(shell, black, warn, -0.21, -0.732, 0.113, 0.113, 0.024);
    screen(shell, warn, -0.21, -0.719, 0.106, 0.106, annunciators, false);
  }

  // Centre pedestal and overhead switch banks.
  const console = new Group();
  console.position.set(0.6, -0.64, -0.19);
  console.rotation.x = -Math.PI / 2;
  shell.add(console);
  box(console, trim, 0, 0, -0.265, 0.49, 1.11, 0.53);
  const overhead = new Group();
  overhead.position.set(0.6, 0.48, -0.18);
  overhead.rotation.x = Math.PI / 2;
  shell.add(overhead);
  box(overhead, edge, 0, 0, -0.05, 0.62, 1.08, 0.1);
  for (const bank of [console, overhead]) {
    for (let col = -1; col <= 1; col++) for (let row = -2; row <= 2; row++) {
      if (bank === console && !col && Math.abs(row) <= 1) continue;
      if (bank === console && col && row === 2) {
        box(bank, black, col * 0.159, 0.41, 0.014, 0.156, 0.199, 0.028);
        screen(bank, col * 0.159, 0.41, 0.029, 0.15, 0.15, keyPanel);
        continue;
      }
      const x = col * (bank === console ? 0.159 : 0.196), y = row * 0.206;
      box(bank, steel, x, y, 0.006, bank === console ? 0.154 : 0.19, 0.2, 0.012);
      for (let i = -1; i <= 1; i++) {
        knob(bank, x + i * 0.043, y - 0.05, 0.016, 0.014);
        for (let j = 0; j < 2; j++) {
          box(bank, black, x + i * 0.043, y + j * 0.046 + 0.022, 0.035, 0.032, 0.036, 0.017);
          box(bank, silver, x + i * 0.043, y + j * 0.046 + 0.029, 0.044, 0.021, 0.003, 0.002);
        }
      }
    }
  }
  for (const sign of [-1, 1]) {
    const x = sign * 0.082;
    const wheel = part(console, round, black, x, 0, 0.024, 0.108, 0.017, 0.108);
    wheel.rotation.z = Math.PI / 2;
    for (let i = -3; i <= 3; i++) {
      const angle = i * 0.42;
      box(console, silver, x, 0.108 * Math.sin(angle), 0.024 + 0.108 * Math.cos(angle), 0.017, 0.024, 0.003).rotation.x = -angle;
    }
  }
  // The thrust levers move, so they stay out of the batches.
  const levers: Group[] = [];
  const leverPaint = new MeshStandardMaterial({ roughness: 0.72, color: silver });
  const gripPaint = new MeshStandardMaterial({ roughness: 0.72, color: black });
  for (const x of [-0.033, 0.033]) {
    box(console, black, x, 0, 0.009, 0.022, 0.38, 0.018);
    const lever = new Group();
    lever.position.set(x, 0, 0.02);
    lever.rotation.x = leverAngle(data.thrust);
    console.add(lever);
    const arm = new Mesh(cube, leverPaint);
    arm.position.set(0, 0, 0.077);
    arm.scale.set(0.018, 0.043, 0.15);
    const grip = new Mesh(round, gripPaint);
    grip.position.set(0, 0, 0.16);
    grip.scale.set(0.034, 0.063, 0.034);
    grip.rotation.z = Math.PI / 2;
    lever.add(arm, grip);
    levers.push(lever);
  }

  shell.updateMatrixWorld(true);
  for (const [geo, objects] of pieces) {
    const batch = new InstancedMesh(geo, surfaces, objects.length);
    objects.forEach((o, i) => {
      batch.setMatrixAt(i, o.matrixWorld);
      batch.setColorAt(i, new Color(o.userData.color));
      o.removeFromParent();
    });
    cabin.add(batch);
  }
  return {
    cabin,
    // Repaint the moving screens and set the levers from new readings.
    show(now: Readings) {
      for (const { pen, map, paint } of live) {
        pen.fillStyle = "#050b11";
        pen.fillRect(0, 0, pen.canvas.width, pen.canvas.height);
        paint(pen, now);
        map.needsUpdate = true;
      }
      for (const lever of levers) lever.rotation.x = leverAngle(now.thrust);
    },
    dispose() {
      cube.dispose();
      round.dispose();
      surfaces.dispose();
      leverPaint.dispose();
      gripPaint.dispose();
      for (const m of panels) {
        m.geometry.dispose();
        m.material.map?.dispose();
        m.material.dispose();
      }
      for (const o of cabin.children) if (o instanceof InstancedMesh) o.dispose();
    },
  };
}

// The lever's tilt on the pedestal: IDLE back, TOGA forward, reverse further back.
export const leverAngle = (thrust: number) => (0.5 - thrust) * 1.6;
