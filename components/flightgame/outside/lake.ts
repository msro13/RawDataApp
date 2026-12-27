// The lake beyond the east service road, looking down runway 35. Each
// row gives metres along from the threshold, then the two banks,
// metres right of the centreline. The southern bay follows the road to
// town. The long finger at the north end leaves the radar on dry ground.
import { faceUp, FLAT, shade, strip, TREE, type Countryside, type P } from "./countrysideGeometry";

const banks = [
  [-444, 1190, 1190], [-412, 1090, 1345], [-255, 962, 1480], [-168, 922, 1460],
  [-34, 765, 1520], [130, 652, 1430], [260, 505, 1455], [390, 485, 1595],
  [540, 569, 1630], [664, 596, 1540], [825, 520, 1320], [915, 492, 1290],
  [1050, 565, 1400], [1220, 612, 1595], [1410, 540, 1630], [1530, 553, 1745],
  [1665, 510, 1760], [1790, 380, 1650], [1920, 260, 1670], [2100, 231, 1530],
  [2220, 284, 1480], [2350, 490, 1530], [2470, 635, 1450], [2620, 635, 1205],
  [2760, 775, 1120], [2820, 940, 940],
];

// Interpolate the banks separately so even deeply indented coves can be
// meshed in short strips. Round off both ends with a vertical tangent.
function sections() {
  const rows: P[][] = [];
  for (let i = 0; i < banks.length - 1; i++) {
    const [a, l, r] = banks[i], [b, u, v] = banks[i + 1];
    const n = Math.ceil(Math.hypot(b - a, Math.max(Math.abs(u - l), Math.abs(v - r))) / 23);
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const at = (col: number) => {
        const p = banks[i][col], q = banks[i + 1][col];
        const m = i ? (q - banks[i - 1][col]) / 2 : col ? q - p : 0;
        const k = i + 2 < banks.length ? (banks[i + 2][col] - p) / 2 : col ? q - p : 0;
        return p + t * (m + t * (3 * (q - p) - 2 * m - k + t * (m + k - 2 * (q - p))));
      };
      const z = at(0);
      const ripple = (x: number) => 12 * Math.sin(x / 33) + 5 * Math.sin(x / 14) + 2 * Math.sin(x / 5);
      const taper = Math.min(1, (z + 444) / 65, (2820 - z) / 85);
      rows.push([[z, at(1) + taper * ripple(z)], [z, at(2) + taper * ripple(z + 71)]]);
    }
  }
  rows.push([[2820, 940], [2820, 940]]);
  return rows;
}

const rows = sections();
export const shore = [...rows.map(row => row[0]), ...rows.slice(1, -1).reverse().map(row => row[1])];

// Keep the large woods and farm plots back from the lake. The bank has
// its own smaller groups of trees, shared by both renderers.
export function byLake(a: number, r: number) {
  return a > -510 && a < 2900 && r > 165 && r < 1850;
}

export function layLake(land: Countryside, rand: () => number) {
  const pts = rows.flat();
  const tris: number[] = [];
  for (let i = 0; i < pts.length - 2; i += 2) {
    if (i > 0) tris.push(i, i + 1, i + 2);
    if (i < pts.length - 4) tris.push(i + 2, i + 1, i + 3);
  }
  land.flats.push({ kind: FLAT.water, colour: 0x466976, pts, shore, tris: faceUp(pts, tris), along: 0, lift: 3 });

  const n = shore.length;
  const closed = [...shore, shore[0]];
  land.flats.push({ kind: FLAT.field, colour: 0x56643a, ...strip(closed, 36), along: 0, lift: 1 });
  land.flats.push({ kind: FLAT.gravel, colour: 0xa59f90, ...strip(closed, 10), along: 0, lift: 2 });
  for (let i = 0; i < n; i++) {
    const [a, r] = shore[i];
    const [a0, r0] = shore[(i + n - 1) % n], [a1, r1] = shore[(i + 1) % n];
    const len = Math.hypot(a1 - a0, r1 - r0);
    // Leave open stretches between stands of spruce and willow. Lower
    // scrub on the airport side keeps the water visible from short final.
    const grove = Math.sin(i / 13) + 0.6 * Math.sin(i / 4) + rand();
    if (grove < (r < 700 ? 0.55 : -0.25)) continue;
    for (let k = 0; k < (grove > 1.1 ? 2 : 1); k++) {
      const bush = rand() < 0.35 || r < 470;
      const pine = !bush && rand() < 0.29 && r > 850;
      const radius = bush ? 2 + rand() * 2.6 : 4 + rand() * 4.4;
      const d = (radius + 4 + rand() * (bush ? 4 : 19)) / len;
      const height = bush ? radius * 0.7 : radius * (pine ? 2.8 : 1.9);
      land.trees.push({
        a: a + (r1 - r0) * d + rand() * 5, r: r - (a1 - a0) * d,
        height, radius, kind: bush ? TREE.bush : pine ? TREE.conifer : TREE.broadleaf,
        colour: shade(bush ? 0x6a7337 : pine ? 0x223f30 : 0x405c34, 0.78 + rand() * 0.5),
      });
    }
  }
}
