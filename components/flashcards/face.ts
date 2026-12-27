// Which face a card is drawn in: the deck deals them black and white by
// turns (23 Dec 2026, the user), the first one as the page is, black in the
// dark look and white in the light one, and every piece of a card reads its
// colours from here.
import { createContext, useContext } from "react";

import { CARD_FACES, type CardFace } from "@/components/flightgame/theme";

export const faceOf = (i: number, scheme: keyof typeof CARD_FACES = "dark"): CardFace =>
  CARD_FACES[i % 2 === 0 ? scheme : scheme === "dark" ? "light" : "dark"];

export const FaceContext = createContext<CardFace>(CARD_FACES.dark);
export const useFace = () => useContext(FaceContext);

// A piece's styles, made once for each face.
export function faceStyles<T>(make: (f: CardFace) => T): (f: CardFace) => T {
  const dark = make(CARD_FACES.dark);
  const light = make(CARD_FACES.light);
  return (f) => (f === CARD_FACES.light ? light : dark);
}
