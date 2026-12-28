// Autoflight (AP/FD and A/THR) state for the A320 family. Mode names are the
// FMA's. Managed lateral navigation, managed descent and the final approach
// modes (NAV, DES, FINAL APP) come with the FMS.

export type VerticalMode =
  | "SRS"
  | "CLB"
  | "OP CLB"
  | "OP DES"
  | "ALT*"
  | "ALT"
  | "V/S"
  | "FPA"
  | "G/S*"
  | "G/S"
  // The landing modes, common to both columns (FCOM PRO-NOR-SRP-01-70):
  // LAND from 400 ft RA, FLARE from 50–40 ft, ROLL OUT on the runway.
  | LandingMode;

export type LandingMode = "LAND" | "FLARE" | "ROLL OUT";

export type LateralMode = "RWY" | "RWY TRK" | "HDG" | "TRK" | "LOC*" | "LOC" | "GA TRK" | LandingMode;

export type ThrustMode =
  | "MAN TOGA"
  | "MAN FLX"
  | "MAN MCT"
  | "MAN THR"
  | "THR CLB"
  | "THR MCT"
  | "THR IDLE"
  | "IDLE" // in an autoland's flare, about 30 ft RA (PRO-NOR-SRP-01-70 p.678)
  | "SPEED"
  | "MACH"
  | "A.FLOOR"
  | "TOGA LK";

// FMGS flight phases: they choose the managed speed.
export type FlightPhase =
  | "PREFLIGHT"
  | "TAKEOFF"
  | "CLIMB"
  | "CRUISE"
  | "DESCENT"
  | "APPROACH"
  | "GO AROUND";

// The landing capability each FMGC computes in the approach (FCOM
// PRO-NOR-SRP-01-70 p.688), shown in the FMA's fourth column.
export type Capability = "CAT 1" | "CAT 2" | "CAT 3 SINGLE" | "CAT 3 DUAL";

// ARMED: the levers are beyond the CL detent (manual thrust, A/THR blue).
export type AthrState = "OFF" | "ARMED" | "ACTIVE";

export type Fcu = {
  speedManaged: boolean;
  speedKt: number; // selected CAS
  machMode: boolean; // the selected target is a Mach number
  mach: number;
  headingDeg: number; // selected heading, or track in TRK/FPA (no wind: the same)
  altitudeFt: number;
  vsFpm: number;
  fpaDeg: number;
  trkFpa: boolean; // HDG V/S – TRK FPA pushbutton
};

// Performance data the crew enters (MCDU PERF pages). Heights are above the
// runway: departure for take-off, destination for the go-around.
export type PerfData = {
  v2Kt: number;
  vappKt: number;
  flexTempC?: number;
  thrRedAglFt: number;
  accAglFt: number;
  gaThrRedAglFt: number;
  gaAccAglFt: number;
  speedLimitKt: number; // 250 kt below 10,000 ft
  speedLimitAltFt: number;
  climbKt: number;
  climbMach: number;
  cruiseAltFt: number;
  cruiseMach: number;
  descentKt: number;
  descentMach: number;
  // PERF APPR: the destination's wind, the average ATC or the ATIS gives
  // without the gusts (FCOM PRO-NOR-SOP-16 p.519; FCTM NO-080 p.145), true like
  // the runway's course. The ground speed mini takes its headwind along
  // the runway. None entered: no wind.
  approachWind?: { fromDeg: number; speedKt: number };
  // PERF APPR's minimum: a CAT I's DA in the BARO field, a CAT II or III's
  // DH in the RADIO field (FCTM NO-120 p.171); the FMA shows it in the
  // approach phase. None entered: none shown.
  minimum?: { ref: "BARO" | "RADIO"; ft: number };
};

export type AutoflightState = {
  t: number; // s since the autoflight started
  fcu: Fcu;
  ap1: boolean;
  ap2: boolean;
  fd1: boolean;
  fd2: boolean;
  athr: AthrState;
  vertical: VerticalMode | null;
  lateral: LateralMode | null;
  locArmed: boolean;
  gsArmed: boolean;
  thrustMode: ThrustMode | null;
  lvrClb: boolean; // LVR CLB flashing: set the levers to CL
  phase: FlightPhase;
  holdTrackDeg: number; // RWY TRK and GA TRK
  srsTargetKt: number;
  liftoffT: number | null;
  prevCasKt: number | null;
  casRateKtS: number; // speed trend
  headwindKt: number | null; // ADIRS: the headwind along the heading, kt (ground speed mini)
  // Approach phase below 700 ft RA: VAPP and the tower's headwind as they
  // were there; new PERF APPR entries no longer count (FCOM DSC-22_30).
  apprMemo: { vappKt: number; towerHeadwindKt: number } | null;
  // The A/THR was disconnected by a pushbutton since the last step (the
  // instinctive disconnect, or the FCU's A/THR): it cancels TOGA LK.
  athrDisc?: boolean;
  // The landing capability with APPR armed or engaged (sim/autoflight/
  // capability.ts); absent: none shown.
  capability?: Capability | null;
  // Triple clicks so far (a capability downgrade, a mode reversion: FCOM
  // DSC-31-10); the warning computer sounds one for each increase.
  clickN?: number;
};
