import type { AircraftProfile, ConfId, HighLiftConfig } from "../profile";

const deg = (d: number) => (d * Math.PI) / 180;

// One slat/flap configuration. Flapped configurations share the protection
// fractions (FBW A32NX FAC tables, relative to α0), the load-factor limits
// 0..+2 g and VLS = 1.23·VS1g; θmax is 30° except in CONF FULL.
const conf = (
  id: ConfId,
  slatsDeg: number,
  flapsDeg: number,
  CLmax: number,
  CLalpha: number,
  alpha0Deg: number,
  CD0: number,
  k: number,
  vfeKt: number,
  transitS: number,
  thetaMaxDeg = 30
): HighLiftConfig => ({
  id,
  slatsDeg,
  flapsDeg,
  CLmax,
  CLalpha,
  alpha0: deg(alpha0Deg),
  CD0,
  k,
  clProtFrac: 0.88,
  clFloorFrac: 0.94,
  vfeKt,
  vlsFactor: 1.23,
  nzMin: 0,
  nzMax: 2,
  thetaMax: deg(thetaMaxDeg),
  transitS,
});

// A320ceo with CFM56-5B4 engines: the aircraft of the EGKK → EGSS training
// session. Sources: research_notes/A350 flight game physics realism/
// real_a320_engines_performance.md and real_a320_handling_fbw.md. Values
// marked "estimate" or "calibrated" are tuned against the targets in
// __tests__/a320.test.ts until the FCOM and QRH extracts replace them.
export const A320CEO_CFM56: AircraftProfile = {
  name: "A320ceo CFM56-5B4",

  // Aero, clean
  S: 122.6, // wing area, m² (Jenkinson, Civil Jet Aircraft Design)
  // 1 g stall CL: FBW's 171 KTAS clean stall at ~79 t gives 1.33 (computed)
  CLmax: 1.35,
  // OpenAP polar 0.018 + 0.039·CL² on 124 m² (0.0182 on 122.6 m²); CD0
  // raised to put green dot on the pilots' 2·W + 85 kt (calibrated)
  CD0: 0.019,
  k: 0.039,
  // Lift slope 5.6/rad at M0.4 rising to 6.6/rad at M0.8 (estimate; JSBSim
  // 5.3 at low speed), so cruise at M0.78 reads ≈2.5° of pitch
  CLalphaLow: 5.6,
  CLalphaHigh: 6.6,
  CLalphaMachLow: 0.4,
  CLalphaMachHigh: 0.8,
  alpha0: deg(-2), // zero-lift AoA (FBW −1.84°, JSBSim −2.7°)
  // Drag rise ΔCD0 (FBW A32NX flight_model.cfg, sim)
  waveDrag: [
    [0.7, 0],
    [0.75, 0.0008],
    [0.8, 0.0015],
    [0.85, 0.01],
    [0.9, 0.15],
  ],

  // Engines: 2 × CFM56-5B4
  thrustStatic: 236_000, // N, 2 × 117.9 kN static SL (ICAO databank via OpenAP)
  // TOGA lapse 1 − 0.00162·V + 1.42e-6·V²: 0.922 / 0.851 / 0.789 / 0.734 at
  // 50 / 100 / 150 / 200 kt, as the Bartel-Young deck (computed)
  togaLapseA: 0.00162,
  togaLapseB: 1.42e-6,
  togaLapseVmaxKt: 570,
  sigmaExp: 0.73,
  mctFrac: 0.9, // estimate (no sourced MCT/TOGA ratio)
  // CL = 0.46·T0·σ^0.73 fits OpenAP within 8 % from SL to FL390 (computed);
  // at low speed CL stays near 70 % of TOGA, so the thrust reduction after a
  // FLEX take-off is a moderate step (estimate)
  clbFrac: 0.46,
  clbFracOfToga: 0.7,
  // Lever detents on 0..1 from TLA 0/25/35/45° (secondary)
  leverCl: 25 / 45,
  leverMct: 35 / 45,
  // Manual thrust: the lever commands N1 (FADEC), so level flight at 220 kt
  // needs the levers about half-way to CL; thrust-linear levers put it a
  // quarter of the way, close to IDLE.
  leverLaw: "n1",
  // Spool state: idle 0.20 (FBW low idle N1 19.6 %); approach idle 0.28
  // (estimate). Rates ≈9 %/s low, ≈18 %/s high, from the forum figures
  // (29→67 % in 4 s, 67→83 % in 1 s): idle to 95 % TOGA in ≈6.5 s, from
  // approach idle in ≈5.5 s (CS 25.119: ≤ 8 s)
  n1Idle: 0.2,
  n1IdleApproach: 0.28,
  n1Exp: 1.8,
  n1UpRateLow: 0.09,
  n1UpRateMid: 0.14,
  n1UpRateHigh: 0.18,
  n1DownRate: 0.2, // estimate

  // Sidestick (A320-derived, as the A350 game). The dead band is about 3 dp
  // of thumb on a phone; stickExpo shapes roll only, pitch has its own
  // gearing in pitchRateLaw. FBW also rate-limits the stick at 4 /s.
  stickDeadband: 0.05,
  stickExpo: 0.7,
  stickRate: 4,

  // Lateral normal law (FBW A32NX LateralNormalLaw and docs)
  phiHold: deg(33),
  phiMaxClean: deg(67),
  phiMaxProt: deg(45), // α-prot; the HSP's 40° is not modelled separately
  rollRateMax: deg(15), // 15°/s × lateral stick
  rollRateProt: deg(15), // not reduced in α-prot
  rollBackAt66: deg(15),
  rollBackAt71: deg(20),
  rollBackOverLimit: deg(15),
  rollRateCmdMax: deg(20),
  rollTau: 0.3, // estimate

  // Pitch normal law, clean (FBW A32NX PitchNormalLaw and docs)
  thetaMax: deg(30), // 25° in CONF FULL (see highLift)
  thetaMin: deg(-15),
  thetaLowSpeedReductionDeg: 5, // between VLS + 25 and VLS + 5
  thetaProtGPerDeg: 0.1, // estimate
  nzMin: -1,
  nzMax: 2.5,
  // The load-factor law's (unused: the A320 flies pitchRateLaw)
  tauPitch: 0.5,
  pathHoldGain: 0.3,
  pathCaptureDelay: 1,
  // C* law (FBW A32NX PitchNormalLaw; Niedermeier & Lambregts, ICAS 2012):
  // crossover at the classic 240 kt (FBW uses 100 m/s). Response, gains
  // and gearing calibrated on the handling targets (estimate): pitch-rate
  // overshoot ≈1.5 clean and ≈1.3 in CONF 3 (Gibson: 1–3), the attitude
  // kept after a release with no reversal, full aft still 2.5 g clean. The
  // gearing is softer near neutral than the real stick's linear demand
  // (a thumb has about 1 cm of travel and no force cue): about 2.5° of
  // attitude in 2 s for 30 dp of thumb (of 67 dp)
  pitchRateLaw: {
    crossoverMs: 123,
    tauQ: 0.25,
    holdGain: 1,
    alphaGain: 2, // as tauPitch's 0.5 s
    stickExpo: 0.8,
  },
  // The stall past CLmax, reached in alternate law only (StallSpec; the
  // game's estimates, tuned in sim/failures/__tests__/stall.test.ts).
  stall: {
    liftLossPerDeg: 0.04,
    liftFloor: 0.6,
    dragPerDeg: 0.02,
    breakDegS: 3,
    breakRampDeg: 3,
    maxExcessDeg: 18,
  },

  // High-AoA protection, clean (FBW FAC tables relative to α0: α-prot at
  // 0.79 and α-floor at 0.90 of the α-max lift; VLS 1.28·VS1g)
  clAlphaMaxFrac: 0.93,
  clFloorFrac: 0.9,
  clProtFrac: 0.79,
  vlsFactor: 1.28,
  alphaProtSpeedDampDegPerKts: 0.8,
  alphaProtPitchWashoutDeg: 22.5,
  // α-prot ends on a push beyond half the stick's travel, or any push held
  // 0.5 s below α-max (FCOM: more than 8° forward, or 0.5° for 0.5 s)
  protExitStick: -0.5,
  protExitDelay: 0.5,
  floorMaxMach: 0.6,
  floorMinAltFt: 100,
  togaLkClearLever: 0.05,
  togaLkClearByAthrOff: true,
  // SPEED SPEED SPEED: CONF 2 and beyond, 100–2,000 ft RA, below the FAC's
  // threshold (FCOM DSC-22_40; docs/extracts/systems/speeds.md): VLS − 7.5
  // kt on −3° at 1 kt/s of deceleration, 6 kt higher per degree steeper
  // (the FCOM's VLS − 7/8 at −3° and VLS − 1/2 at −4°); 4 kt per kt/s of
  // deceleration is an estimate, the FCOM giving only 1 kt/s.
  lowEnergy: {
    minConf: 3,
    raFt: [100, 2000],
    fcom: { refFpaDeg: -3, belowVlsKt: 7.5, perFpaDegKt: 6, refDecelKtS: 1, perDecelKtSKt: 4, decelTauS: 1 },
  },

  // High-speed protection: VMO 350 kt / MMO 0.82, from VMO + 6 kt; full
  // forward stick then holds about VMO + 16 kt (FBW docs and code)
  vmoKt: 350,
  mmo: 0.82,
  hspTriggerKt: 6,
  hspAnticipationS: 3,
  hspGainGPerKt: 0.03,
  hspMaxG: 0.75,
  hspFwdFadeKt: 16,

  // Ground
  crashSinkFpm: 1000, // game design choice
  crashBankDeg: 10, // game design choice
  rotationMaxDeg: 15, // pitch with full aft stick on the ground (SRS target)
  rotationRateDeg: 3, // °/s (FCTM: about 3°/s)
  groundRollLevelRateDeg: 10,
  muRoll: 0.02,
  idleLeverMax: 0.05,

  // Slats/flaps: angles and VFE (FBW, matching the placards), CLmax from
  // the stall speeds the notes derive (clean 1.35 and FULL 2.8 anchored,
  // the steps between interpolated), α0 for realistic pitch attitudes
  // (≈3° on a 3° glide path in CONF FULL), polar steps calibrated so that
  // CONF FULL + gear needs ≈40 kN on a 3° path (estimate). Transit times are
  // estimates.
  highLift: {
    configs: [
      conf("1", 18, 0, 1.95, 5.4, -3.5, 0.025, 0.04, 230, 7),
      conf("1+F", 18, 10, 2.15, 5.3, -7.3, 0.031, 0.041, 215, 6),
      conf("2", 22, 15, 2.35, 5.2, -9, 0.037, 0.042, 200, 6),
      conf("3", 22, 20, 2.55, 5.1, -11, 0.043, 0.043, 185, 4),
      conf("FULL", 27, 40, 2.8, 5.0, -13.5, 0.051, 0.044, 177, 10, 25),
    ],
    autoRetractKt: 210, // flap auto-retraction 1+F → 1
    takeoffVlsFactor: 1.13, // FCOM PRO-SUP-10 p.799
    vmcaMaxKt: 112, // at -2,000 ft, the table's highest (FCOM LIM-13 p.1017)
    sFactor: 1.22, // S = 1.21–1.23·VS1g clean (Airbus, via search snippet)
    fFactor: 1.22, // estimate, on VS1g CONF 1+F
  },
  gear: {
    CD0: 0.017, // OpenAP
    extendS: 12, // estimate
    retractS: 10, // estimate
    vleKt: 280,
    mle: 0.67,
  },
  speedbrake: {
    CD0: 0.03, // JSBSim 0.04 at full; +1 kt/s at 250 kt (notes: 0.75–1.5)
    liftLossCL: 0.06, // estimate: VLS a few knots higher
    fullS: 2, // estimate
  },
  groundSpoilers: {
    CD0: 0.07, // estimate
    liftFactor: 0.3, // estimate
    fullS: 1, // estimate
    minArmedRtoKt: 72,
  },
  reverser: {
    efficiency: 0.4, // estimate: MAX REV ≈ 35 kN at 130 kt
    n1Max: 0.72, // estimate
    deployS: 2, // estimate
  },
  // Firmer than the aircraft's (decided 20 Nov 2026, the user: LO should
  // stop the way MAX did): LO 4.4 m/s² after 1 s, about what MAX gave on
  // the 0.45 grip before; MED 5.2 after 0.5 s; MAX all the grip there is,
  // 0.62 (about 6 m/s²), at once. From 129 kt at idle: LO stops in about
  // 16 s and 550 m, MED 13 s and 460 m, MAX 11 s and 370 m. The A320's own
  // (FCOM DSC-32-30): LO 1.7 m/s² after 4 s, MED 3 after 2 s.
  brakes: {
    muMax: 0.62, // dry runway with anti-skid, for the game (0.45 before)
    autobrakeDecel: { LO: 4.4, MED: 5.2 }, // m/s²
    autobrakeDelayS: { LO: 1, MED: 0.5 },
    pedalDisarm: 0.3, // estimate
  },
  // The rudder pedals' nose-wheel steering, ±6° (FCOM DSC-32-20); the side
  // force at speed an estimate, for the game: 0.15 g turns 1.3°/s at
  // 130 kt, 3°/s at 60 kt, 6.3°/s at 26 kt, then the nose wheel's 6°:
  // 4.9°/s at 20 kt.
  steering: { maxDeg: 6, latAccelG: 0.15 },
  // The rudder (RudderSpec), estimates for the game: full pedal holds 16° of
  // sideslip at approach speed, enough to decrab the demonstrated 38 kt
  // crosswind at VAPP (asin(38/135) ≈ 16°); reached in about 2 s; 0.45 g a
  // radian of sideslip at 135 kt (side force from the fuselage and fin), so
  // a 6° decrab turns the path 0.4°/s toward the nose.
  rudder: { maxSideslipDeg: 16, tauS: 0.7, sideForceG: 0.45, refKt: 135 },
  // FlyByWire A32NX pitch normal law (PitchNormalLaw, flare mode): the
  // attitude, lag-filtered over 20 s, is memorised at 50 ft RA; from 30 ft
  // it ramps to −2° in 8 s ((θ + 2)/8 °/s, ≈0.7 °/s for a 3.5° approach
  // attitude); the law fades in over 1 s and out over 5 s; the commanded
  // attitude lags 0.2 s and moves at most 12 °/s. Retuned 20 Nov 2026 (the
  // user: the flare oscillated up and down; FCOM DSC-27-20-10-20 "essentially
  // a direct stick-to-elevator relationship, with some damping from load
  // factor and pitch-rate feedbacks"): the stick linear, 20° of attitude at
  // full deflection as FBW's, not through the in-flight law's curve (a small
  // pull did nothing, half stick 5°); FBW's 0.1 g per degree of attitude
  // error up to 150 kt TAS, now taken from where the attitude will be 1.2 s
  // ahead at its pitch rate (the pitch-rate damping), so the nose stops
  // where it is asked to instead of overshooting into a balloon, and a
  // release lowers it at about 2°/s (was 5°/s). From 30 ft at 700 fpm, a
  // pull held at 0.2, 0.3 or 0.4 touches down at about 550, 420 or 220 fpm
  // after a 4.5–5 s float (headless, sim/aircraft/__tests__).
  flare: {
    beginFt: 30, // FCTM NO-170
    autoland: { raFt: [40, 50], tauS: 3.75, sinkFps: 2 }, // heights: FCOM PRO-NOR-SRP-01-70 p.678; the rest estimates
    memAltFt: 50,
    rampAltFt: 30,
    targetDeg: -2,
    rampTimeS: 8,
    memFilterS: 20,
    blendInS: 1,
    blendOutS: 5,
    stickDeg: 20,
    stickExpo: 0,
    rateDampS: 1.2,
    cmdLagS: 0.2,
    cmdRateDegS: 12,
    gainGPerDeg: [
      [150, 0.1],
      [200, 0.15],
      [250, 0.2],
      [300, 0.3],
    ],
  },

  // Landing gear, from the FlyByWire A32NX flight model's contact points
  // (flight_model.cfg, feet from its datum, the CG 9.42 ft behind it) and
  // the FCOM: main wheels 4.61 ft behind and 9.83 ft below the CG; nose
  // wheel 36.86 ft ahead (wheelbase 12.64 m, Airbus ACAP); track 7.59 m
  // (ACAP). The CG at rest 8.89 ft up (A32NX static_cg_height), so the main
  // shock absorbers sit 0.29 m compressed. The tail point is placed so the
  // tail touches at the FCOM's 13.5° with the shock absorbers extended and
  // 11.7° fully compressed (PRO-NOR-SOP-19 p.564), 53.97 ft behind the main
  // wheels as A32NX's rear fuselage point: a stroke of 0.54 m. 89 % of the
  // weight on the main gear (from the wheel positions). The spring's preload
  // and shape and the damping are estimates, tuned (__tests__/gear.test.ts)
  // so the CG's load factor peaks near 1.3 g for a 200 fpm touchdown,
  // 1.7 g at 340 fpm, and reaches Airbus's 2.6 g hard-landing inspection
  // threshold near the 10 ft/s (600 fpm) design sink rate.
  landingGear: {
    main: { aftM: 1.405, belowM: 2.996, halfTrackM: 3.795 },
    nose: { fwdM: 11.235, belowM: 2.671 },
    tail: { aftM: 17.855, aboveM: 0.954 },
    mainShare: 0.89,
    strut: {
      strokeM: 0.543,
      staticM: 0.286,
      refMassKg: 64_000,
      preload: 0.15,
      exponent: 2,
      tyreM: 0.06,
      dampLinear: 90_000,
      dampQuad: 40_000,
      reboundFactor: 2.5,
      bottomStiffness: 2e7,
    },

    derotationDegS: 1.5, // estimate
    derotationMaxDegS: 4, // estimate
    spanM: 34.1, // A320ceo with wingtip fences
    // FCOM PRO-NOR-SOP-19 p.562 (3° ILS, 4° of pitch): the ILS antenna at
    // 50 ft over the threshold with the main gear at 37 ft, the pilots'
    // eyes at 56 ft. With the main wheels 3.09 m below the CG at 4°, the
    // antenna is 0.88 m above the CG and the eyes 2.71 m; how far ahead
    // they are is an estimate (the antenna in the radome, the eyes in the
    // cockpit), which only sets how they rise and fall with the pitch.
    ilsAntenna: { fwdM: 17, aboveM: -0.31 },
    eye: { fwdM: 15.5, aboveM: 1.63 },
    // A32NX: RA 1 antennas 9.89 and 9.19 m behind the CG, RA 2 11.27 and
    // 11.96 m, all 1.8 m above the ground at rest; cables 22.4 and 21.4 ft;
    // installation delay 57 ft.
    radioAltimeters: [
      { txAftM: 9.89, rxAftM: 9.19, belowM: 0.91, cableFt: 22.4 },
      { txAftM: 11.27, rxAftM: 11.96, belowM: 0.91, cableFt: 21.4 },
    ],
    raInstallationDelayFt: 57,
  },

  // Initial condition: clean, level at 3,000 ft and 220 kt (just above green
  // dot at 64 t), on the A350 game's default localizer heading
  initAltFt: 3000,
  initCasKt: 220,
  initHeadingDeg: 90,
  initMass: 64_000, // kg, typical landing weight (MLW 64.5–66 t)
};
