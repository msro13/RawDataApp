// A pedestal control cut from the Airbus A350 cockpit poster
// (assets/pedestal, built from the poster at 3 px per point): the plate, and
// the moving parts on the same canvas, shifted down by `shift` poster pixels.
// The plate is scaled so its `frame` fits the box, or, stretched, fills it
// (taller than the poster draws it, for a longer travel); what falls
// outside the box is clipped. A warp stretches some heights of the plate
// and squeezes others (a lever's travel longer where it needs precision).
import React from "react";
import { Image, type ImageSourcePropType, View } from "react-native";

// The plates' colour, behind and around the cut-outs: the poster's blue-grey
// (#607180) made graphite by scripts/poster/graphite.py.
export const POSTER_PLATE = "#373b3f";

export type Art = {
  w: number; // canvas, poster pixels
  h: number;
  frame: [number, number, number, number]; // x0, y0, x1, y1 kept in view
};

// s across (and for text), sy down: the same unless stretched.
export type ArtFit = { s: number; sy: number; left: number; top: number };

// Poster heights and where they are drawn, in poster pixels, both
// increasing; identity before the first and after the last.
export type Warp = [number, number][];

// Scale and placement of the canvas in a width × height box: the frame is
// fitted and centred across, and put at the top; stretched, it fills the
// box both ways.
export function artFit(art: Art, width: number, height: number, stretch = false): ArtFit {
  const [x0, y0, x1, y1] = art.frame;
  const s = Math.min(width / (x1 - x0), height / (y1 - y0));
  const sx = stretch ? width / (x1 - x0) : s;
  const sy = stretch ? height / (y1 - y0) : s;
  return { s: sx, sy, left: width / 2 - ((x0 + x1) / 2) * sx, top: -y0 * sy };
}

type Props = {
  width: number;
  height: number;
  art: Art;
  plate: ImageSourcePropType;
  parts: { source: ImageSourcePropType; shift: number }[];
  stretch?: boolean;
  warp?: Warp; // the plate's (parts are shifted whole)
  // Extra drawing in poster pixels: x → left + x * s, y → top + y * sy.
  children?: (fit: ArtFit) => React.ReactNode;
};

export default function PosterPart({ width, height, art, plate, parts, stretch, warp, children }: Props) {
  const fit = artFit(art, width, height, stretch);
  const box = { position: "absolute" as const, left: fit.left, width: art.w * fit.s, height: art.h * fit.sy };
  // The warped plate: one slice per band between the warp's heights, each
  // the plate scaled to fit the band (half a pixel more, so no seams show).
  const knots: Warp = warp ? [[0, 0], ...warp, [art.h, art.h]] : [];
  const slices = knots.slice(1).map(([y1, d1], i) => {
    const [y0, d0] = knots[i];
    const scale = (d1 - d0) / (y1 - y0);
    return (
      <View
        key={`w${y0}`}
        style={{
          position: "absolute",
          left: fit.left,
          width: art.w * fit.s,
          top: fit.top + d0 * fit.sy,
          height: (d1 - d0) * fit.sy + 0.5,
          overflow: "hidden",
        }}
      >
        <Image
          source={plate}
          resizeMode="stretch"
          style={{ position: "absolute", left: 0, width: art.w * fit.s, top: -y0 * scale * fit.sy, height: art.h * scale * fit.sy }}
        />
      </View>
    );
  });
  return (
    // Clear round the art: the graphite plates show what they stand on.
    <View style={{ width, height, overflow: "hidden" }}>
      {warp ? slices : <Image source={plate} resizeMode="stretch" style={[box, { top: fit.top }]} />}
      {parts.map((p, i) => (
        <Image key={i} source={p.source} resizeMode="stretch" style={[box, { top: fit.top + p.shift * fit.sy }]} />
      ))}
      {children?.(fit)}
    </View>
  );
}
