export type ChoiceProps<T extends string> = {
  value: T;
  options: readonly T[];
  label: string; // for VoiceOver
  onChange: (v: T) => void;
  labelOf?: (v: T) => string;
};
