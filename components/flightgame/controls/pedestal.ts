// Colours of the A320 pedestal controls: light blue-grey plates, dark slots,
// black levers, white markings, red A/T disconnect buttons.
export const PEDESTAL = {
  plate: "#8fb5d0",
  plateEdge: "#5f86a2",
  slot: "#23272e",
  slotFrame: "#6f97b2",
  notch: "#55748c",
  lever: "#1c1c21",
  leverEdge: "#3c3c44",
  red: "#e5251f",
  label: "#ffffff",
} as const;

// Font size of the plate markings for a control of this width.
export const markingFont = (width: number) => Math.max(8, Math.min(12, width * 0.06));
