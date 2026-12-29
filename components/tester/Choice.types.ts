export type ChoiceProps<T extends string> = {
  value: T | null; // null: nothing chosen yet
  options: readonly T[];
  label: string; // for VoiceOver
  onChange: (v: T) => void;
  labelOf?: (v: T) => string;
  placeholder?: string; // the dropdown's text while nothing is chosen
  inset?: boolean; // the dropdown inside a card
};
