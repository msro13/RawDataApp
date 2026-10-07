// The game's buttons in the PFD's corner: reset and close, sound below.
export type GameButtonsProps = {
  size: number; // diameter
  muted: boolean;
  onReset: () => void;
  onClose: () => void;
  onToggleSound: () => void;
};
