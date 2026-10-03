// Flight mode annunciator: what the top of the PFD shows, column by column.
// Active modes are green (engagement column: white), armed modes blue.
import type { AircraftState } from "../aircraft/state";
import { M_TO_FT } from "../units";
import { altArmed } from "./autoflight";
import type { AutoflightState, PerfData } from "./types";

export type Fma = {
  thrust: string[]; // A/THR mode, one or two lines ("MAN", "FLX +60")
  thrustMessage?: string; // "LVR CLB" (flashing)
  vertical: string;
  verticalArmed: string[];
  lateral: string;
  lateralArmed: string[];
  ap: string; // "AP1", "AP2", "AP1+2"
  fd: string; // "1 FD 2", "1 FD -", "- FD 2"
  athr: string; // "A/THR"
  athrActive: boolean; // white when active, blue when armed
};

const signed = (v: number, digits = 0) => `${v >= 0 ? "+" : ""}${v.toFixed(digits)}`;

export function fma(af: AutoflightState, s: AircraftState, perf: PerfData): Fma {
  const thrust =
    af.thrustMode === null
      ? []
      : af.thrustMode === "MAN FLX"
        ? ["MAN", `FLX ${signed(perf.flexTempC ?? 0)}`]
        : af.thrustMode.startsWith("MAN ")
          ? ["MAN", af.thrustMode.slice(4)]
          : [af.thrustMode];
  const vertical =
    af.vertical === "V/S"
      ? `V/S ${signed(af.fcu.vsFpm)}`
      : af.vertical === "FPA"
        ? `FPA ${signed(af.fcu.fpaDeg, 1)}°`
        : (af.vertical ?? "");
  const verticalArmed = [
    ...(altArmed(af, -s.z * M_TO_FT) ? ["ALT"] : []),
    ...(af.gsArmed ? ["G/S"] : []),
  ];
  const ap = af.ap1 && af.ap2 ? "AP1+2" : af.ap1 ? "AP1" : af.ap2 ? "AP2" : "";
  const fd = af.fd1 || af.fd2 ? `${af.fd1 ? "1" : "-"} FD ${af.fd2 ? "2" : "-"}` : "";
  return {
    thrust,
    ...(af.lvrClb ? { thrustMessage: "LVR CLB" } : {}),
    vertical,
    verticalArmed,
    lateral: af.lateral ?? "",
    lateralArmed: af.locArmed ? ["LOC"] : [],
    ap,
    fd,
    athr: af.athr === "OFF" ? "" : "A/THR",
    athrActive: af.athr === "ACTIVE",
  };
}
