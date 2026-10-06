// A pedestal control cut from the Airbus A350 cockpit poster
// (assets/pedestal, built from the poster at 3 px per point): the plate, and
// the moving parts on the same canvas, shifted down by `shift` poster pixels.
// The plate is scaled so its `frame` fits the box; what falls outside the
// box is clipped.
import React from "react";
import { Image, type ImageSourcePropType, View } from "react-native";

// The poster's panel colour, behind and around the cut-outs.
export const POSTER_PLATE = "#607180";

export type Art = {
  w: number; // canvas, poster pixels
  h: number;
  frame: [number, number, number, number]; // x0, y0, x1, y1 kept in view
};

export type ArtFit = { s: number; left: number; top: number };

// Scale and placement of the canvas in a width × height box: the frame is
// fitted and centred across, and put at the top.
export function artFit(art: Art, width: number, height: number): ArtFit {
  const [x0, y0, x1, y1] = art.frame;
  const s = Math.min(width / (x1 - x0), height / (y1 - y0));
  return { s, left: width / 2 - ((x0 + x1) / 2) * s, top: -y0 * s };
}

type Props = {
  width: number;
  height: number;
  art: Art;
  plate: ImageSourcePropType;
  parts: { source: ImageSourcePropType; shift: number }[];
  // Extra drawing in poster pixels: x → left + x * s, y → top + y * s.
  children?: (fit: ArtFit) => React.ReactNode;
};

export default function PosterPart({ width, height, art, plate, parts, children }: Props) {
  const fit = artFit(art, width, height);
  const box = { position: "absolute" as const, left: fit.left, width: art.w * fit.s, height: art.h * fit.s };
  return (
    <View style={{ width, height, overflow: "hidden", backgroundColor: POSTER_PLATE }}>
      <Image source={plate} resizeMode="stretch" style={[box, { top: fit.top }]} />
      {parts.map((p, i) => (
        <Image key={i} source={p.source} resizeMode="stretch" style={[box, { top: fit.top + p.shift * fit.s }]} />
      ))}
      {children?.(fit)}
    </View>
  );
}
