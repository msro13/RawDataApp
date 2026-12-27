// The replay's picture as ReplayOverlay.tsx sees it, whoever draws it:
// Three.js (ReplayCanvas.tsx) or Unity (outside/unity/UnityReplay.tsx).
import type { Ref, RefObject } from "react";

import type { GameLivery } from "@/components/aircraft/choice";
import type { ReplayTrack } from "@/sim/game/replay";

import type { OutsideWeather } from "../outside/scene";
import type { Clip } from "./clip";

export type Commands = {
  play(restart: boolean): void;
  pause(): void;
  seek(t: number): void;
  compare(show: boolean): void;
  centre(): void;
  runway(on: boolean): void;
  record(technical: boolean): void;
};

// Expo can send arbitrary JSON arguments. Validate them at the bridge.
export type ReplayHandle = { [K in keyof Commands]: (...args: unknown[]) => void };

export const handleOf = (controls: RefObject<Commands | null>): ReplayHandle => ({
  play: (restart) => controls.current?.play(restart === true),
  pause: () => controls.current?.pause(),
  seek: (t) => { if (typeof t === "number" && Number.isFinite(t)) controls.current?.seek(t); },
  compare: (show) => controls.current?.compare(show === true),
  centre: () => controls.current?.centre(),
  runway: (on) => controls.current?.runway(on === true),
  record: (technical) => controls.current?.record(technical === true),
});

export type ReplayPictureProps = {
  ref: Ref<ReplayHandle>;
  livery: GameLivery; // the exterior drawn (Home's choice); every one flies the A320's recording
  track: ReplayTrack;
  ghost: ReplayTrack | null;
  weather: OutsideWeather;
  result: string;
  onReady: (supported: boolean) => Promise<void>;
  onFailed: () => Promise<void>;
  onProgress: (time: number, playing: boolean, touched: boolean) => Promise<void>;
  onClip: (clip: Clip | null) => Promise<void>;
};
