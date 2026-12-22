export type ToggleProps = {
  value: boolean;
  onChange: (on: boolean) => void;
  label: string; // for VoiceOver: the words beside it are the page's
};
