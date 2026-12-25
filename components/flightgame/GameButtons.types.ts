// The game's buttons: sound, reset and close, in the top bar (in landscape,
// in the PFD's corner).
export type GameButtonsProps = {
  size: number; // diameter
  muted: boolean;
  onReset: () => void;
  onClose: () => void;
  onToggleSound: () => void;
  onJoystick?: () => void; // a joystick or a controller is in use: to its setup
  // The button asking for its second tap (reset and close end the approach:
  // in flight the game screen asks twice), shown in red.
  asking?: "reset" | "close" | null;
  onSky?: boolean; // in the top bar, over the windshield's sky
};
