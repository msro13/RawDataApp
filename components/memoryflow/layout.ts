// The cockpit's view and the card with the actions, in the window they have:
// the card under the view, or beside it where the window is wide enough for
// both, a small iPhone on its side (667 × 375) included. Pure, tested in
// components/__tests__/memoryFlow.test.ts.
import { INK, SPACING } from "@/components/flightgame/theme";

const CARD_H = 318; // under the view, over the home indicator
const CARD_LEAST_H = 212; // its head, a line of its words (they scroll), its buttons
const VIEW_LEAST_H = 240;
const VIEW_LEAST_W = 240;
const SIDE_W = 380; // beside it
const SIDE_LEAST_W = 320;

export type FlowLayout = { wide: boolean; view: { w: number; h: number }; side: number; foot: number };

export function flowLayout(width: number, height: number, insets: { right: number; bottom: number }): FlowLayout {
  const foot = Math.max(insets.bottom, SPACING.lg);
  const room = width - insets.right;
  const wide = width > height && room >= SIDE_LEAST_W + VIEW_LEAST_W;
  if (wide) {
    const side = Math.max(SIDE_LEAST_W, Math.min(SIDE_W, Math.round(room / 2)));
    return { wide, view: { w: room - side, h: height }, side, foot };
  }
  // The card's top lies over the view's foot.
  const over = height - foot + INK.cardRadius;
  const h = Math.max(over - CARD_H, Math.min(VIEW_LEAST_H, over - CARD_LEAST_H));
  return { wide, view: { w: width, h: Math.max(0, h) }, side: 0, foot };
}
