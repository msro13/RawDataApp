// Only the parked training deck has these moving overhead fittings and
// lamps. The flight game's gauges never run behind a preparation exercise.
import { CanvasTexture, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from "three";

import { COLORS, FCU } from "../../theme";
import { a320Interior } from "../a320";
import { places } from "../a320Displays";
import { knob, toggleArm, type MovingParts } from "../a320Fittings";
import { cutouts, panelFrame, type PanelName } from "../a320Kit";
import { hardware } from "../sideGeometry";
import { selected, type Action, type Indications } from "./flow";
import { mount } from "./targets";

export const weather = { visibilityM: 10000 };
export const parkedPose = { northM: 1330, eastM: -407, heightFt: 0, headingDeg: 270, pitchDeg: 0, bankDeg: 0 };

const movingIds = ["ir1", "ir2", "ir3", "strobe", "nav", "belts", "smoking", "exit"] as const;
const parts = movingIds.map(id => ({ id, ...mount(id) }));
const { green, white, red, amber, cyan } = COLORS;
const blue = "#539fff";

type Surface = { panel: PanelName; x: number; y: number; w: number; h: number; z: number };
type Draw = (c: CanvasRenderingContext2D, d: Indications) => void;

export async function makeDeck() {
  const extra = new Group();
  const dispose: (() => void)[] = [];
  const update: ((d: Indications) => void)[] = [];
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.4 });
  const moving: MovingParts = (panel, index, f, c) => {
    const part = parts.find(p => p.panel === panel && p.index === index);
    if (!part || (f.kind !== "knob" && f.kind !== "toggle")) return false;
    const ir = f.kind === "knob";
    const h = hardware();
    if (ir) knob(h, f, { ...c, x: 0, y: 0 });
    else toggleArm(h, 5);
    const arm = new Mesh(h.geometry(), material);
    const base = new Group();
    base.applyMatrix4(panelFrame(panel).multiply(new Matrix4().makeTranslation(c.x, c.y, ir ? 0 : 2)));
    base.add(arm);
    extra.add(base);
    update.push(d => {
      const on = part.id === "strobe" ? d.strobe : selected(d, part.id);
      if (ir) arm.rotation.z = on ? 0 : 50 * Math.PI / 180;
      else arm.rotation.x = on ? (part.id === "belts" ? -0.42 : 0) : 0.42;
    });
    dispose.push(() => arm.geometry.dispose());
    return true;
  };
  const interior = await a320Interior(weather, { moving });
  interior.cabin.add(extra);

  // Faces painted directly on the model, in mm around the cutout centre.
  function face(p: Surface, draw: Draw, resolution = 7) {
    const page = document.createElement("canvas");
    page.width = Math.ceil(p.w * resolution);
    page.height = Math.ceil(p.h * resolution);
    const c = page.getContext("2d")!;
    c.translate(page.width / 2, page.height / 2);
    c.scale(resolution, resolution);
    c.textAlign = "center";
    c.textBaseline = "middle";
    const map = new CanvasTexture(page);
    map.colorSpace = SRGBColorSpace;
    const surface = new MeshBasicMaterial({ map, toneMapped: false, transparent: true });
    const mesh = new Mesh(new PlaneGeometry(p.w, p.h), surface);
    mesh.applyMatrix4(panelFrame(p.panel).multiply(new Matrix4().makeTranslation(p.x, p.y, p.z)));
    mesh.renderOrder = 3;
    extra.add(mesh);
    update.push(d => {
      c.clearRect(-p.w, -p.h, p.w * 2, p.h * 2);
      draw(c, d);
      map.needsUpdate = true;
    });
    dispose.push(() => { mesh.geometry.dispose(); surface.dispose(); map.dispose(); });
  }

  // Cover just the dim, printed halves of the pushbuttons. In particular
  // BAT AUTO and CREW SUPPLY ON are indicated by an extinguished OFF.
  function lamp(panel: PanelName, index: number, light: (d: Indications) => [string, string, boolean?] | null) {
    const p = cutouts(panel).fittings[index];
    face({ panel, ...p, w: p.w - 2.5, h: p.h - 2.5, z: 4.85 }, (c, d) => {
      c.fillStyle = "#14191e";
      c.fillRect(-10, -10, 20, 20);
      const lit = light(d);
      if (!lit) return;
      const [word, ink, top] = lit;
      c.font = "bold 3.6px Arial";
      c.fillStyle = c.strokeStyle = ink;
      c.fillText(word, 0, top ? -3.8 : 3.8, 15);
      if (!top) {
        c.lineWidth = 0.38;
        c.strokeRect(-5.4, 1, 10.8, 5.3);
      }
    });
  }
  const button = (id: Action, invert = false) => {
    const { panel, index } = mount(id);
    lamp(panel, index, d => selected(d, id) === invert ? null : invert ? ["OFF", white] : ["ON", blue]);
  };
  button("bat1", true);
  button("bat2", true);
  button("oxygen", true);
  button("ground");
  button("master");
  button("bleed");
  lamp("elec", 10, d => selected(d, "ext") ? ["ON", blue] : ["AVAIL", green, true]);
  lamp("lights", 21, d => d.available ? ["AVAIL", green, true] : selected(d, "start") ? ["ON", blue] : null);
  lamp("lights", 24, d => selected(d, "exit") ? null : ["OFF", amber]);
  for (const [id, index] of [["ir1", 15], ["ir2", 17], ["ir3", 16]] as const) {
    lamp("adirs", index, d => selected(d, id) ? ["ALIGN", white] : null);
  }
  for (const [id, index, agents] of [["apuTest", 0, [7]], ["eng1", 5, [1, 2]], ["eng2", 6, [3, 4]]] as const) {
    const p = cutouts("fire").fittings[index];
    face({ panel: "fire", ...p, w: 37, h: 22, z: 5.3 }, (c, d) => {
      if (d.test !== id) return;
      c.fillStyle = red;
      c.fillRect(-19, -11, 38, 22);
      c.font = "bold 6px Arial";
      c.fillStyle = white;
      c.fillText(id === "apuTest" ? "APU FIRE" : id === "eng1" ? "ENG 1 FIRE" : "ENG 2 FIRE", 0, 0, 34);
    });
    for (const i of agents) lamp("fire", i, d => d.test === id ? ["SQUIB", white, true] : null);
  }

  // The screens start dark. Show only stationary, illustrative indications
  // once powered. No approach data or inferred running-engine figures.
  const openings = places();
  function screen(id: string, lines: string[], ink: string = green) {
    const p = openings.get(id)!;
    face(p, (c, d) => {
      if (!id.startsWith("bat") && !selected(d, "ext")) return;
      c.fillStyle = COLORS.black;
      c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      const size = Math.min(10, p.h * 0.56);
      c.font = `bold ${size}px monospace`;
      c.fillStyle = ink;
      lines.forEach((s, i) => c.fillText(s, 0, (i - (lines.length - 1) / 2) * size * 2, p.w * 0.89));
    }, p.w > 100 ? 2 : 5);
  }
  screen("bat1", ["28.1 V"], FCU.digit);
  screen("bat2", ["28.0 V"], FCU.digit);
  screen("ewd", ["N1      %      N1", "0.0          0.0", "FOB   5340 KG", "PARK BRK"]);
  screen("sd", ["DOOR / OXY", "CKPT OXY", "1550 PSI"]);
  screen("fcu", ["---       ---         05000    -----"], FCU.digit);
  for (const side of ["L", "R"]) {
    screen("baro" + side, ["1013"], FCU.digit);
    screen("mcdu" + side, ["MCDU MENU", "<FMGC"], cyan);
  }
  for (const side of [1, 2]) {
    screen("pfd" + side, ["ATT", "HDG"], red);
    screen("nd" + side, ["MAP NOT AVAIL"], red);
  }

  return {
    cabin: interior.cabin,
    show(d: Indications) { update.forEach(fn => fn(d)); },
    dispose() {
      dispose.forEach(fn => fn());
      material.dispose();
      interior.dispose();
    },
  };
}
