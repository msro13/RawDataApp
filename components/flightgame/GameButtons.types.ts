// The game's buttons: the PFD/ND swap (where the two cannot show side by
// side), sound, reset and close, in the top bar (in landscape, in the
// PFD's corner or under the ND).
export type GameButtonsProps = {
  size: number; // diameter
  muted: boolean;
  onReset: () => void;
  onClose: () => void;
  onToggleSound: () => void;
  display?: "PFD" | "ND"; // the display showing; the swap button names the other
  onToggleDisplay?: () => void;
};
