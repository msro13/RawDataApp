// The app's appearance, light or dark: the device's own setting (27 Dec
// 2026, the user: "a light mode as well depending on what the user has
// selected on his device"; always dark from 13 Nov 2026 until then). A
// screen takes its colours from here, never from theme.ts's INK or HOME,
// which are the dark look's: useLook() where it draws, lookStyles() for its
// styles.
//
// What is always dark says so with <AlwaysDark>: the cockpit and what lies
// over it, the replay, the onboarding's night. The reports and debriefs are
// pages, whatever they open over: <DeviceLook>.
import React, { createContext, useContext, useSyncExternalStore } from "react";
import { Appearance } from "react-native";

import { LOOKS, type Look } from "@/components/flightgame/theme";

export type Scheme = keyof typeof LOOKS;

// Anything but light is dark: the look the app has always had, where the
// device does not say. The web's static render does not know the device:
// it is dark until the page has hydrated (app/+html.tsx hides that moment
// from a light device).
const read = (): Scheme => (Appearance.getColorScheme() === "light" ? "light" : "dark");
const subscribe = (changed: () => void) => {
  const sub = Appearance.addChangeListener(changed);
  return () => sub.remove();
};

const Device = createContext<Scheme>("dark");
const Shown = createContext<Scheme>("dark");

// At the root: follows the device while the app runs.
export function LookProvider({ children }: { children: React.ReactNode }) {
  const device = useSyncExternalStore<Scheme>(subscribe, read, () => "dark");
  return (
    <Device.Provider value={device}>
      <Shown.Provider value={device}>{children}</Shown.Provider>
    </Device.Provider>
  );
}

export function AlwaysDark({ children }: { children: React.ReactNode }) {
  return <Shown.Provider value="dark">{children}</Shown.Provider>;
}

export function DeviceLook({ children }: { children: React.ReactNode }) {
  return <Shown.Provider value={useContext(Device)}>{children}</Shown.Provider>;
}

export const useColorScheme = (): Scheme => useContext(Shown);
// The status bar's words on a page (react-native-screens' statusBarStyle).
export const useBarStyle = () => (useColorScheme() === "dark" ? "light" : "dark");
export const useLook = (): Look => LOOKS[useColorScheme()];

// Styles (or any value) made of the look's colours, once for each look:
//   const useStyles = lookStyles(({ INK }) => StyleSheet.create({ … }));
export function lookStyles<T>(make: (look: Look) => T): () => T {
  const made: Partial<Record<Scheme, T>> = {};
  return function useLookStyles() {
    const scheme = useColorScheme();
    return (made[scheme] ??= make(LOOKS[scheme]));
  };
}
