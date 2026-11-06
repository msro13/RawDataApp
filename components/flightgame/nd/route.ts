// The game's approach as the ND draws it, fixed on the ground (metres north
// and east, the simulation's x and y): the route the aircraft was set up to
// fly from its start (on its heading to INTCPT on the localizer, a fly-by
// turn onto it, then down the final approach course past FF to RW at the
// threshold), the runway, and the localizer course outside the joining
// point. The TO waypoint is the first one the aircraft is not yet abeam of.
import type { AircraftState } from "@/sim/aircraft/state";
import { D2R, M_TO_FT, NM_TO_M, PHYS, R2D } from "@/sim/units";
import { defaultILS, runwayFrame, type RunwayILS } from "@/sim/world/ils";

export type GroundPt = { n: number; e: number }; // metres north and east

export type NdWaypoint = {
  id: string;
  at: GroundPt;
  outNm: number; // from the threshold, out along the final approach course
  cstr?: string; // an "at" altitude constraint
};

export type NdRoute = {
  path: GroundPt[]; // from the start to the threshold
  waypoints: NdWaypoint[];
  threshold: GroundPt;
  runwayEnd: GroundPt;
  locFrom: GroundPt; // the localizer course, outbound from the joining point
  locTo: GroundPt;
  courseDeg: number; // the final approach course, inbound
};

const RUNWAY_NM = 1.6; // about 3 km
const TURN_BANK_DEG = 25; // the turn onto the localizer, as the FMS draws it
const LOC_OUT_NM = 40;

// On the extended centreline, outNm out from the threshold.
function onCourse(ils: RunwayILS, outNm: number): GroundPt {
  const c = ils.runwayCourseRad;
  return { n: ils.thresholdX_m - outNm * NM_TO_M * Math.cos(c), e: ils.thresholdY_m - outNm * NM_TO_M * Math.sin(c) };
}

// Where the glideslope meets altFt, NM out from the threshold.
const glideslopeNm = (ils: RunwayILS, altFt: number) =>
  (altFt / M_TO_FT - ils.thresholdElevation_m - ils.tch_m) / Math.tan(ils.glidePathDeg * D2R) / NM_TO_M;

// The route from the start state; joinNm is where it joins the localizer
// (the start's distance on final; established, the start itself) and gsKt
// the ground speed of the turn onto it.
export function ndRoute(s0: AircraftState, joinNm: number | undefined, gsKt: number, runwayId: string, ils: RunwayILS = defaultILS): NdRoute {
  const start = { n: s0.x, e: s0.y };
  const { along_m, cross_m } = runwayFrame(s0, ils);
  const startOut = along_m / NM_TO_M;
  const established = Math.abs(cross_m) < 50;
  const join = established ? startOut : (joinNm ?? startOut);
  const intercept = onCourse(ils, join);
  const threshold = onCourse(ils, 0);
  const c = ils.runwayCourseRad;
  const d = { n: Math.cos(c), e: Math.sin(c) }; // inbound

  const path: GroundPt[] = [start];
  if (!established) {
    // A fly-by turn at 25° of bank from the start's leg onto the course,
    // kept inside the legs (in east-north axes: x east, y north).
    const legM = Math.hypot(intercept.n - start.n, intercept.e - start.e);
    const a = { x: (intercept.e - start.e) / legM, y: (intercept.n - start.n) / legM };
    const b = { x: d.e, y: d.n };
    const turn = Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y)));
    if (turn > 1 * D2R) {
      const gs = Math.max(gsKt, 60) / (3600 / NM_TO_M); // m/s
      const radius = (gs * gs) / (PHYS.g * Math.tan(TURN_BANK_DEG * D2R));
      const t = Math.tan(turn / 2);
      const tangent = Math.min(radius * t, 0.8 * Math.min(legM, join * NM_TO_M));
      const r = tangent / t;
      const left = a.x * b.y - a.y * b.x > 0; // counterclockwise
      const A = { x: intercept.e - tangent * a.x, y: intercept.n - tangent * a.y };
      const normal = left ? { x: -a.y, y: a.x } : { x: a.y, y: -a.x };
      const centre = { x: A.x + r * normal.x, y: A.y + r * normal.y };
      const n = Math.max(2, Math.ceil((turn * R2D) / 5));
      for (let i = 0; i <= n; i++) {
        const phi = ((left ? 1 : -1) * turn * i) / n;
        const vx = A.x - centre.x;
        const vy = A.y - centre.y;
        path.push({
          e: centre.x + vx * Math.cos(phi) - vy * Math.sin(phi),
          n: centre.y + vx * Math.sin(phi) + vy * Math.cos(phi),
        });
      }
    } else {
      path.push(intercept);
    }
  }
  path.push(threshold);

  const waypoints: NdWaypoint[] = [];
  if (!established) waypoints.push({ id: "INTCPT", at: intercept, outNm: join });
  const startFt = -s0.z * M_TO_FT;
  const ffNm = glideslopeNm(ils, startFt);
  if (ffNm < join - 0.2) {
    waypoints.push({ id: `FF${runwayId}`, at: onCourse(ils, ffNm), outNm: ffNm, cstr: String(Math.round(startFt / 10) * 10) });
  }
  waypoints.push({ id: `RW${runwayId}`, at: threshold, outNm: 0 });

  return {
    path,
    waypoints,
    threshold,
    runwayEnd: onCourse(ils, -RUNWAY_NM),
    locFrom: intercept,
    locTo: onCourse(ils, join + LOC_OUT_NM),
    courseDeg: ((c * R2D) % 360 + 360) % 360,
  };
}

export type ToWaypoint = { id: string; brgDeg: number; distNm: number };

// The TO waypoint: the first the aircraft is not yet abeam of, with its
// bearing and distance from the aircraft; none past the threshold.
export function toWaypoint(route: NdRoute, s: AircraftState, ils: RunwayILS = defaultILS): ToWaypoint | undefined {
  const outNm = runwayFrame(s, ils).along_m / NM_TO_M;
  const wp = route.waypoints.find((w) => w.outNm < outNm);
  if (!wp) return undefined;
  const dn = wp.at.n - s.x;
  const de = wp.at.e - s.y;
  return { id: wp.id, brgDeg: ((Math.atan2(de, dn) * R2D) % 360 + 360) % 360, distNm: Math.hypot(dn, de) / NM_TO_M };
}

// The smallest range that shows the runway from the start.
export function defaultRangeNm(route: NdRoute, ranges: readonly number[]): number {
  const far = Math.max(
    ...[route.threshold, route.runwayEnd, ...route.waypoints.map((w) => w.at)].map(
      (p) => Math.hypot(p.n - route.path[0].n, p.e - route.path[0].e) / NM_TO_M
    )
  );
  return ranges.find((r) => r >= far) ?? ranges[ranges.length - 1];
}
