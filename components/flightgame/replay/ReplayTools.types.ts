import type { SFSymbol } from "expo-symbols";

export type Options = {
  actions: { label: string; icon: SFSymbol; run: () => void }[];
};
export type Modes = { technical: boolean; change: (technical: boolean) => void };
export type Transport = {
  playing: boolean;
  ended: boolean;
  toggle: () => void;
  restart: () => void;
  touchdown: () => void;
};
