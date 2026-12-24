export type MoreItem = {
  icon: "speaker.wave.2" | "trash";
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export type MoreMenuProps = {
  items: MoreItem[];
  size: number;
  // Whether the web's list is out; the system's menu keeps its own state.
  open: boolean;
  onOpen: (open: boolean) => void;
};
