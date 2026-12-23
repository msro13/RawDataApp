// The countryside under short final (countryside.ts) as C# for the Unity
// windshield: unity/Windshield/Assets/Scripts/CountrysideData.cs, written by
// scripts/scenery/countryside.ts, read by Countryside.cs. In Unity's axes:
// x = r (east of the centreline), z = a (north of the threshold), y up; a
// box's yaw in Unity's degrees (its w along x at 0), a lying cylinder's
// axis yaw (along z at 0). Whole numbers, to keep the file small: lengths
// in centimetres, angles in tenths of a degree, colours by their place in
// the palette.
import type { Countryside } from "./countryside";

const D = 180 / Math.PI;
const cm = (v: number) => Math.round(v * 100);
const tenth = (deg: number) => Math.round(deg * 10);

function ints(name: string, about: string, values: number[], stride: number): string {
  const lines: string[] = [];
  const per = Math.max(stride, Math.floor(24 / stride) * stride);
  for (let i = 0; i < values.length; i += per)
    lines.push(
      "        " +
        values
          .slice(i, i + per)
          .map((v) => (Object.is(v, -0) ? 0 : v))
          .join(",") +
        ","
    );
  return `    // ${about}\n    public static readonly int[] ${name} =\n    {\n${lines.join("\n")}\n    };\n`;
}

export function countrysideCs(c: Countryside): string {
  const palette: number[] = [];
  const index = new Map<number, number>();
  const colour = (rgb: number) => {
    let i = index.get(rgb);
    if (i === undefined) {
      i = palette.length;
      palette.push(rgb);
      index.set(rgb, i);
    }
    return i;
  };
  const flats: number[] = [];
  const points: number[] = [];
  const tris: number[] = [];
  for (const f of c.flats) {
    // The texture's rows' way in Unity's axes: (x, z) of `along`, as yaw.
    flats.push(f.kind, colour(f.colour), f.lift, tenth(f.along * D), points.length / 2, tris.length, f.tris.length);
    for (const [a, r] of f.pts) points.push(cm(r), cm(a));
    tris.push(...f.tris);
  }
  const boxes: number[] = [];
  for (const b of c.boxes) boxes.push(cm(b.r), cm(b.a), cm(b.w), cm(b.d), cm(b.h), cm(b.y0), tenth(b.turn * D - 90), colour(b.colour), b.look);
  const roofs: number[] = [];
  for (const o of c.roofs) roofs.push(cm(o.r), cm(o.a), cm(o.w), cm(o.d), cm(o.y0), cm(o.rise), tenth(o.turn * D - 90), colour(o.colour));
  const cylinders: number[] = [];
  for (const k of c.cylinders) cylinders.push(cm(k.r), cm(k.y), cm(k.a), cm(k.radius), cm(k.length), k.upright ? 1 : 0, tenth(k.turn * D), colour(k.colour));
  const trees: number[] = [];
  for (const t of c.trees) trees.push(cm(t.r), cm(t.a), cm(t.radius), cm(t.height), t.kind, colour(t.colour));
  const solid: number[] = [];
  c.solid.colours.forEach((rgb, i) => {
    for (const [a, y, r] of c.solid.tris.slice(i * 3, i * 3 + 3)) solid.push(cm(r), cm(y), cm(a));
    solid.push(colour(rgb));
  });
  return [
    "// The countryside under short final, laid out by",
    "// components/flightgame/outside/countryside.ts and written here by",
    "// scripts/scenery/countryside.ts (npx tsx scripts/scenery/countryside.ts):",
    "// do not edit; Countryside.cs builds it. x east of the centreline, z north",
    "// of the threshold, in centimetres; angles in tenths of a degree; colours",
    "// by their place in Colours (0xRRGGBB, sRGB).",
    "public static class CountrysideData",
    "{",
    ints("Colours", "The palette.", palette, 8),
    ints(
      "Flats",
      "Flat ground: kind (0 field, 1 rows, 2 paved, 3 water, 4 tarmac, 5 gravel), colour, level, the rows' yaw (from z toward x), first point, first index, indices.",
      flats,
      7
    ),
    ints("Points", "Their points: x, z.", points, 2),
    ints("Tris", "Their triangles, by point from the flat's first, clockwise in (z, x): three.js's up, Unity's down.", tris, 3),
    ints("Boxes", "Boxes on the ground: x, z, w, d, h, y0, yaw, colour, look (0 plain, 1 house, 2 metal, 3 leafy).", boxes, 9),
    ints("Roofs", "Pitched roofs, the ridge along w: x, z, w, d, eaves, rise, yaw, colour.", roofs, 8),
    ints("Cylinders", "Cylinders: x, y (an upright one's foot, a lying one's axis), z, radius, length, upright, yaw, colour.", cylinders, 8),
    ints("Trees", "Trees: x, z, radius, height, kind (0 broadleaf, 1 conifer, 2 bush), colour.", trees, 6),
    ints("Solid", "Mound and flyover triangles: three points (x, y, z), colour; wound as Tris.", solid, 10),
    "}",
    "",
  ].join("\n");
}
