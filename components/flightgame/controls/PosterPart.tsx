// A pedestal control cut from the Airbus A350 cockpit poster
// (assets/pedestal, built from the poster at 3 px per point): the plate, and
// the moving parts on the same canvas, shifted down by `shift` poster pixels.
// The plate is scaled so its `frame` fits the box, or, stretched, fills it
// (taller than the poster draws it, for a longer travel); what falls
// outside the box is clipped.
import React from "react";
import { Image, type ImageSourcePropType, View } from "react-native";

// The poster's panel colour, behind and around the cut-outs.
export const POSTER_PLATE = "#607180";

export type Art = {
  w: number; // canvas, poster pixels
  h: number;
  frame: [number, number, number, number]; // x0, y0, x1, y1 kept in view
};

// s across (and for text), sy down: the same unless stretched.
export type ArtFit = { s: number; sy: number; left: number; top: number };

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
  // Extra drawing in poster pixels: x → left + x * s, y → top + y * sy.
  children?: (fit: ArtFit) => React.ReactNode;
};

export default function PosterPart({ width, height, art, plate, parts, stretch, children }: Props) {
  const fit = artFit(art, width, height, stretch);
  const box = { position: "absolute" as const, left: fit.left, width: art.w * fit.s, height: art.h * fit.sy };
  return (
    <View style={{ width, height, overflow: "hidden", backgroundColor: POSTER_PLATE }}>
      <Image source={plate} resizeMode="stretch" style={[box, { top: fit.top }]} />
      {parts.map((p, i) => (
        <Image key={i} source={p.source} resizeMode="stretch" style={[box, { top: fit.top + p.shift * fit.sy }]} />
      ))}
      {children?.(fit)}
    </View>
  );
}
