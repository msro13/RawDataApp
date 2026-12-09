// The app's memory, for the windshield spike's readout (ios/FtbProbeModule.swift):
// the physical footprint iOS judges the app by, and what is left before it
// ends the app; -1 where the module is not in the build (the web, Android).
// And the phone's heat (0 nominal, 1 fair, 2 serious, 3 critical; -1 unknown)
// and Low Power Mode (null unknown).
import { requireOptionalNativeModule } from "expo";

type FtbProbe = {
  footprintMB(): number;
  availableMB(): number;
  thermalState(): number;
  lowPowerMode(): boolean;
};

const probe = requireOptionalNativeModule<FtbProbe>("FtbProbe");

export const footprintMB = (): number => probe?.footprintMB() ?? -1;
export const availableMB = (): number => probe?.availableMB() ?? -1;
export const thermalState = (): number => probe?.thermalState() ?? -1;
export const lowPowerMode = (): boolean | null => probe?.lowPowerMode() ?? null;
