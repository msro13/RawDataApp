// The app's memory, for the windshield spike's readout (ios/FtbProbeModule.swift):
// the physical footprint iOS judges the app by, and what is left before it
// ends the app; -1 where the module is not in the build (the web, Android).
import { requireOptionalNativeModule } from "expo";

type FtbProbe = { footprintMB(): number; availableMB(): number };

const probe = requireOptionalNativeModule<FtbProbe>("FtbProbe");

export const footprintMB = (): number => probe?.footprintMB() ?? -1;
export const availableMB = (): number => probe?.availableMB() ?? -1;
