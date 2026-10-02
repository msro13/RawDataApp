// Geodesy for the session. The simulation flies in a flat local frame
// (x = north, y = east in metres, altitude = height above MSL), so positions
// from charts (WGS-84 latitude/longitude) are projected onto the plane tangent
// to the ellipsoid at a scenario origin. Within ~50 NM of the origin, distances
// in that plane are within a metre of the ellipsoid distance; the frame's grid
// north differs from true north by the meridian convergence, which
// gridNorthOffset() gives at any point. Runway courses must be computed in the
// frame from both thresholds so that the localizer and the runway agree.
//
// Angles in degrees at the API, radians inside. Magnetic variation is East
// positive (chart "VAR 1°W" is -1).

export type LatLon = { lat: number; lon: number };

// WGS-84
const A = 6378137.0;
const F = 1 / 298.257223563;
const B = A * (1 - F);
const E2 = F * (2 - F);

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

export const normalizeDeg = (deg: number) => ((deg % 360) + 360) % 360;

type Ecef = { x: number; y: number; z: number };

function toEcef(latR: number, lonR: number, h = 0): Ecef {
  const sinLat = Math.sin(latR);
  const n = A / Math.sqrt(1 - E2 * sinLat * sinLat);
  return {
    x: (n + h) * Math.cos(latR) * Math.cos(lonR),
    y: (n + h) * Math.cos(latR) * Math.sin(lonR),
    z: (n * (1 - E2) + h) * sinLat,
  };
}

// Horizontal plane tangent to the ellipsoid at `origin`.
export class LocalFrame {
  readonly origin: LatLon;
  private readonly o: Ecef;
  private readonly sinLat: number;
  private readonly cosLat: number;
  private readonly sinLon: number;
  private readonly cosLon: number;

  constructor(origin: LatLon) {
    this.origin = origin;
    const lat = origin.lat * RAD;
    const lon = origin.lon * RAD;
    this.o = toEcef(lat, lon);
    this.sinLat = Math.sin(lat);
    this.cosLat = Math.cos(lat);
    this.sinLon = Math.sin(lon);
    this.cosLon = Math.cos(lon);
  }

  // Metres north and east of the origin.
  toLocal(p: LatLon): { north: number; east: number } {
    const e = toEcef(p.lat * RAD, p.lon * RAD);
    const dx = e.x - this.o.x;
    const dy = e.y - this.o.y;
    const dz = e.z - this.o.z;
    return {
      east: -this.sinLon * dx + this.cosLon * dy,
      north: -this.sinLat * this.cosLon * dx - this.sinLat * this.sinLon * dy + this.cosLat * dz,
    };
  }

  // Inverse of toLocal (Newton iteration, sub-millimetre).
  toLatLon(north: number, east: number): LatLon {
    const m = (A * (1 - E2)) / Math.pow(1 - E2 * this.sinLat * this.sinLat, 1.5);
    const n = A / Math.sqrt(1 - E2 * this.sinLat * this.sinLat);
    let lat = this.origin.lat * RAD + north / m;
    let lon = this.origin.lon * RAD + east / (n * this.cosLat);
    const h = 1e-7;
    for (let k = 0; k < 8; k++) {
      const p = this.toLocal({ lat: lat * DEG, lon: lon * DEG });
      const en = north - p.north;
      const ee = east - p.east;
      if (Math.abs(en) < 1e-5 && Math.abs(ee) < 1e-5) break;
      const pLat = this.toLocal({ lat: (lat + h) * DEG, lon: lon * DEG });
      const pLon = this.toLocal({ lat: lat * DEG, lon: (lon + h) * DEG });
      const a11 = (pLat.north - p.north) / h;
      const a12 = (pLon.north - p.north) / h;
      const a21 = (pLat.east - p.east) / h;
      const a22 = (pLon.east - p.east) / h;
      const det = a11 * a22 - a12 * a21;
      lat += (a22 * en - a12 * ee) / det;
      lon += (-a21 * en + a11 * ee) / det;
    }
    return { lat: lat * DEG, lon: lon * DEG };
  }

  // Grid bearing (degrees, signed) of true north at p: a true bearing β is
  // grid bearing β + offset.
  gridNorthOffset(p: LatLon): number {
    const a = this.toLocal(p);
    const b = this.toLocal({ lat: p.lat + 1e-4, lon: p.lon });
    return Math.atan2(b.east - a.east, b.north - a.north) * DEG;
  }

  trueToGrid(trueDeg: number, at: LatLon): number {
    return normalizeDeg(trueDeg + this.gridNorthOffset(at));
  }

  gridToTrue(gridDeg: number, at: LatLon): number {
    return normalizeDeg(gridDeg - this.gridNorthOffset(at));
  }
}

export const trueToMagnetic = (trueDeg: number, variationEastDeg: number) =>
  normalizeDeg(trueDeg - variationEastDeg);

export const magneticToTrue = (magneticDeg: number, variationEastDeg: number) =>
  normalizeDeg(magneticDeg + variationEastDeg);

// Vincenty inverse on WGS-84: distance and initial/final true bearings.
export function inverse(p1: LatLon, p2: LatLon) {
  const L = (p2.lon - p1.lon) * RAD;
  const tanU1 = (1 - F) * Math.tan(p1.lat * RAD);
  const cosU1 = 1 / Math.sqrt(1 + tanU1 * tanU1);
  const sinU1 = tanU1 * cosU1;
  const tanU2 = (1 - F) * Math.tan(p2.lat * RAD);
  const cosU2 = 1 / Math.sqrt(1 + tanU2 * tanU2);
  const sinU2 = tanU2 * cosU2;

  let lambda = L;
  let sinLambda = 0;
  let cosLambda = 1;
  let sinSigma = 0;
  let cosSigma = 1;
  let sigma = 0;
  let cosSqAlpha = 1;
  let cos2SigmaM = 0;
  for (let k = 0; k < 200; k++) {
    sinLambda = Math.sin(lambda);
    cosLambda = Math.cos(lambda);
    const t1 = cosU2 * sinLambda;
    const t2 = cosU1 * sinU2 - sinU1 * cosU2 * cosLambda;
    sinSigma = Math.sqrt(t1 * t1 + t2 * t2);
    if (sinSigma === 0) return { distanceM: 0, initialBearingDeg: 0, finalBearingDeg: 0 };
    cosSigma = sinU1 * sinU2 + cosU1 * cosU2 * cosLambda;
    sigma = Math.atan2(sinSigma, cosSigma);
    const sinAlpha = (cosU1 * cosU2 * sinLambda) / sinSigma;
    cosSqAlpha = 1 - sinAlpha * sinAlpha;
    cos2SigmaM = cosSqAlpha !== 0 ? cosSigma - (2 * sinU1 * sinU2) / cosSqAlpha : 0;
    const C = (F / 16) * cosSqAlpha * (4 + F * (4 - 3 * cosSqAlpha));
    const prev = lambda;
    lambda =
      L +
      (1 - C) *
        F *
        sinAlpha *
        (sigma + C * sinSigma * (cos2SigmaM + C * cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM)));
    if (Math.abs(lambda - prev) < 1e-12) break;
  }
  const uSq = (cosSqAlpha * (A * A - B * B)) / (B * B);
  const bigA = 1 + (uSq / 16384) * (4096 + uSq * (-768 + uSq * (320 - 175 * uSq)));
  const bigB = (uSq / 1024) * (256 + uSq * (-128 + uSq * (74 - 47 * uSq)));
  const deltaSigma =
    bigB *
    sinSigma *
    (cos2SigmaM +
      (bigB / 4) *
        (cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM) -
          (bigB / 6) * cos2SigmaM * (-3 + 4 * sinSigma * sinSigma) * (-3 + 4 * cos2SigmaM * cos2SigmaM)));
  const distanceM = B * bigA * (sigma - deltaSigma);
  const a1 = Math.atan2(cosU2 * sinLambda, cosU1 * sinU2 - sinU1 * cosU2 * cosLambda);
  const a2 = Math.atan2(cosU1 * sinLambda, -sinU1 * cosU2 + cosU1 * sinU2 * cosLambda);
  return {
    distanceM,
    initialBearingDeg: normalizeDeg(a1 * DEG),
    finalBearingDeg: normalizeDeg(a2 * DEG),
  };
}

// Vincenty direct on WGS-84: the point at distanceM along the true bearing.
export function destination(p: LatLon, bearingDeg: number, distanceM: number): LatLon {
  const alpha1 = bearingDeg * RAD;
  const sinAlpha1 = Math.sin(alpha1);
  const cosAlpha1 = Math.cos(alpha1);
  const tanU1 = (1 - F) * Math.tan(p.lat * RAD);
  const cosU1 = 1 / Math.sqrt(1 + tanU1 * tanU1);
  const sinU1 = tanU1 * cosU1;
  const sigma1 = Math.atan2(tanU1, cosAlpha1);
  const sinAlpha = cosU1 * sinAlpha1;
  const cosSqAlpha = 1 - sinAlpha * sinAlpha;
  const uSq = (cosSqAlpha * (A * A - B * B)) / (B * B);
  const bigA = 1 + (uSq / 16384) * (4096 + uSq * (-768 + uSq * (320 - 175 * uSq)));
  const bigB = (uSq / 1024) * (256 + uSq * (-128 + uSq * (74 - 47 * uSq)));

  let sigma = distanceM / (B * bigA);
  let sinSigma = 0;
  let cosSigma = 1;
  let cos2SigmaM = 0;
  for (let k = 0; k < 200; k++) {
    cos2SigmaM = Math.cos(2 * sigma1 + sigma);
    sinSigma = Math.sin(sigma);
    cosSigma = Math.cos(sigma);
    const deltaSigma =
      bigB *
      sinSigma *
      (cos2SigmaM +
        (bigB / 4) *
          (cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM) -
            (bigB / 6) * cos2SigmaM * (-3 + 4 * sinSigma * sinSigma) * (-3 + 4 * cos2SigmaM * cos2SigmaM)));
    const prev = sigma;
    sigma = distanceM / (B * bigA) + deltaSigma;
    if (Math.abs(sigma - prev) < 1e-12) break;
  }
  sinSigma = Math.sin(sigma);
  cosSigma = Math.cos(sigma);
  cos2SigmaM = Math.cos(2 * sigma1 + sigma);
  const x = sinU1 * sinSigma - cosU1 * cosSigma * cosAlpha1;
  const lat = Math.atan2(
    sinU1 * cosSigma + cosU1 * sinSigma * cosAlpha1,
    (1 - F) * Math.sqrt(sinAlpha * sinAlpha + x * x)
  );
  const lambda = Math.atan2(sinSigma * sinAlpha1, cosU1 * cosSigma - sinU1 * sinSigma * cosAlpha1);
  const C = (F / 16) * cosSqAlpha * (4 + F * (4 - 3 * cosSqAlpha));
  const L =
    lambda -
    (1 - C) *
      F *
      sinAlpha *
      (sigma + C * sinSigma * (cos2SigmaM + C * cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM)));
  return { lat: lat * DEG, lon: p.lon + L * DEG };
}

// One coordinate as charts and AIPs print it, to signed decimal degrees:
// "N51 08.9", "51°08'53.2\"N", "N510853.20", "W0001125", "-0.1903"…
export function parseAngle(text: string): number {
  const t = text.trim().toUpperCase();
  const hemi = t.match(/[NSEW]/)?.[0];
  const sign = hemi === "S" || hemi === "W" || (!hemi && t.startsWith("-")) ? -1 : 1;
  const parts = t
    .replace(/[NSEW°'"′″º]/g, " ")
    .replace(/^-/, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => {
      const v = Number(p);
      if (!Number.isFinite(v)) throw new Error(`Cannot read "${text}"`);
      return p;
    });
  if (parts.length === 0) throw new Error(`Cannot read "${text}"`);

  let deg: number;
  if (parts.length === 1) {
    const [whole, frac = ""] = parts[0].split(".");
    const degDigits = hemi === "E" || hemi === "W" ? 3 : 2;
    if (hemi && whole.length === degDigits + 4) {
      // Packed DDMMSS(.s) / DDDMMSS(.s)
      deg =
        Number(whole.slice(0, degDigits)) +
        Number(whole.slice(degDigits, degDigits + 2)) / 60 +
        Number(`${whole.slice(degDigits + 2)}.${frac}`) / 3600;
    } else if (hemi && whole.length === degDigits + 2) {
      // Packed DDMM(.m) / DDDMM(.m)
      deg = Number(whole.slice(0, degDigits)) + Number(`${whole.slice(degDigits)}.${frac}`) / 60;
    } else {
      deg = Number(parts[0]);
    }
  } else {
    const [d, m = "0", s = "0"] = parts;
    deg = Number(d) + Number(m) / 60 + Number(s) / 3600;
  }
  return sign * deg;
}

// A position as printed on a chart: "N51 08.9 W000 11.4",
// "510853N 0001125W", "51.1481, -0.1903"…
export function parseLatLon(text: string): LatLon {
  const t = text.trim().toUpperCase();
  const prefixed = t.match(/^([NS][^EW]+)([EW].+)$/);
  if (prefixed) return { lat: parseAngle(prefixed[1]), lon: parseAngle(prefixed[2]) };
  const suffixed = t.match(/^(.+?[NS])[\s,/]*(.+[EW])$/);
  if (suffixed) return { lat: parseAngle(suffixed[1]), lon: parseAngle(suffixed[2]) };
  const decimal = t.split(/[\s,/]+/).filter(Boolean);
  if (decimal.length === 2) return { lat: parseAngle(decimal[0]), lon: parseAngle(decimal[1]) };
  throw new Error(`Cannot read position "${text}"`);
}
