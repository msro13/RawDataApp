export type SliderProps = {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void; // only when the stepped value changes
  label: string; // for VoiceOver
  valueText?: string; // what VoiceOver reads for the value
};

// The slider's value at a fraction of its track, on its steps.
export function valueAt(fraction: number, min: number, max: number, step: number): number {
  const f = Math.min(1, Math.max(0, fraction));
  const v = min + Math.round(((max - min) * f) / step) * step;
  return Math.min(max, Math.max(min, Number(v.toFixed(6))));
}
