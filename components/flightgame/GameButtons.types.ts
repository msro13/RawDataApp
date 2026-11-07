// The game's buttons: sound, reset and close, in the top bar (in landscape,
// in the PFD's corner).
export type GameButtonsProps = {
  size: number; // diameter
  muted: boolean;
  onReset: () => void;
  onClose: () => void;
  onToggleSound: () => void;
};
