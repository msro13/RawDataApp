import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Scene, SRGBColorSpace } from "three";

import { centres, panelPose, panelScale } from "./glassProjection";
import { engines, label, navigation, primary, type Readings } from "./instruments";

// Mount the game instruments in the source panel's own poster coordinates.
// Each pair of mirrored displays shares a texture. Keep the surrounding
// legends, OIS, door camera and flight-management pages on the original art.
export function a350Displays(cabin: Scene) {
  function panel(x: number, y: number, z: number, tilt: number, centre: number) {
    const g = new Group();
    g.position.set(x, y, z);
    g.rotation.x = tilt * Math.PI / 180;
    g.scale.setScalar(panelScale);
    cabin.add(g);
    return { g, centre };
  }
  const main = panel(...panelPose);
  const fcu = panel(0.02806, 1.284, 0.071, -5, 1024);
  const standby = panel(0, 0.739, 0.021, -58.2, 267);
  const glass: PlaneGeometry[] = [];
  const surfaces: MeshBasicMaterial[] = [];
  const paints: ((d: Readings) => void)[] = [];

  function screen(paint: typeof primary, w = 512, h = 512) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext("2d", { alpha: false })!;
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    // Mip filtering keeps thin strokes intact on distant glass.
    map.anisotropy = 2;
    const mat = new MeshBasicMaterial({ map, toneMapped: false });
    surfaces.push(mat);
    paints.push(d => {
      c.save();
      c.fillStyle = "#080d13";
      c.fillRect(0, 0, w, h);
      paint(c, d);
      c.restore();
      map.needsUpdate = true;
    });
    return ({ g, centre }: ReturnType<typeof panel>, x: number, y: number, width: number, height: number, depth = 5.2) => {
      const geo = new PlaneGeometry(width, height);
      glass.push(geo);
      const m = new Mesh(geo, mat);
      m.position.set(x - centre, -y, depth);
      g.add(m);
    };
  }

  const pfd = screen(primary);
  const nd = screen(navigation);
  // Retain a true circular horizon and compass. The bottom strips carry
  // live configuration, altitude and distance instead of a fixed flight.
  const info = screen((c, d) => {
    c.fillStyle = "#536773";
    c.fillRect(8, 1, 494, 2);
    label(c, "L/G", 75, 35, 20);
    label(c, d.panel.gearPos >= 0.99 ? "DOWN" : d.panel.gearPos <= 0.01 ? "UP" : "TRANSIT", 75, 79, 24, "#47ff9a");
    label(c, "SPEED BRK", 255, 35, 20);
    label(c, Math.round(d.speedbrake * 100) + "%", 255, 79, 24, "#47ff9a");
    label(c, "FLAPS", 423, 35, 20);
    label(c, d.panel.conf, 423, 79, 24, "#47ff9a");
  }, 512, 120);
  const profile = screen((c, d) => {
    c.fillStyle = "#536773";
    c.fillRect(8, 1, 494, 2);
    c.fillRect(50, 105, 430, 2);
    label(c, "ALT " + Math.round(d.altFt), 76, 24, 19, "#47ff9a");
    label(c, "DME " + d.nd.dmeNm.toFixed(1), 420, 24, 19, "#45ddff");
    c.beginPath();
    c.moveTo(50, 56);
    c.lineTo(480, 56 - Math.max(-48, Math.min(42, d.vsFpm / 32)));
    c.strokeStyle = "#47ff9a";
    c.lineWidth = 3;
    c.stroke();
  }, 512, 120);
  // A350Glass supplies the full PFD and ND above these strips.
  for (const cx of centres) {
    const offset = cx < main.centre ? 76.5 : -76.5;
    const px = cx - offset, nx = cx + offset;
    info(main, px, 394, 153, 38);
    profile(main, nx, 394, 153, 38);
  }
  pfd(standby, 51, 58, 51, 51);
  nd(standby, 483, 58, 51, 51);
  screen(engines, 512, 272)(main, 946.5, 249, 153, 56);
  screen((c, d) => {
    label(c, "L/G   " + (d.panel.gearPos >= 0.99 ? "DOWN" : d.panel.gearPos <= 0.01 ? "UP" : "TRANSIT"), 210, 45, 28, "#47ff9a");
    label(c, "FLAPS   " + d.panel.conf, 210, 91, 28, "#47ff9a");
    if (d.speedbrake > 0) label(c, "SPEED BRK", 210, 137, 27, "#ffb556");
  }, 480, 398)(main, 1099.5, 346, 153, 134);

  // Annunciators on the physical keys follow the same modes as the
  // interactive FCU. Both bars share one material and one geometry.
  const led = new MeshBasicMaterial({ color: 0x6fff8d, toneMapped: false });
  const strip = new PlaneGeometry(7.5, 0.52);
  glass.push(strip);
  surfaces.push(led);
  const keys = [
    ["AP1", 991, 134], ["AP2", 1012, 134], ["ATHR", 1001, 151],
    ["LOC", 962, 156.5], ["APPR", 1089, 156.5],
  ] as const;
  for (const [mode, x, y] of keys) {
    for (const dy of [0, 0.85]) {
      const bar = new Mesh(strip, led);
      bar.position.set(x - fcu.centre, -(y + dy), 2.65);
      fcu.g.add(bar);
      paints.push(d => { bar.visible = d.fcu.lights[mode]; });
    }
  }

  for (const right of [false, true]) {
    screen((c, { fcu: f }) => {
      const fields = right
        ? [["ALT", f.alt.text, f.alt.dot], [f.trkFpa ? "FPA" : "V/S", f.vs.text, false]] as const
        : [[f.spd.mach ? "MACH" : "SPD", f.spd.text, f.spd.dot], [f.trkFpa ? "TRK" : "HDG", f.hdg.text, f.hdg.dot]] as const;
      fields.forEach(([name, text, dot], i) => {
        const x = 81 + i * 166;
        label(c, name, x, 14, 17);
        label(c, text, x, 47, 36);
        if (dot) label(c, "•", x + 65, 41, 28);
      });
    }, 328, 72)(fcu, right ? 1064 : 939, 107, 83, 18, 0.7);
  }
  return {
    update(d: Readings) {
      paints.forEach(paint => paint(d));
    },
    dispose() {
      glass.forEach(g => g.dispose());
      surfaces.forEach(m => {
        m.map?.dispose();
        m.dispose();
      });
    },
  };
}
