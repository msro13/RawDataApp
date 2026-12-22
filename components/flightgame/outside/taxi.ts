// Background aircraft in the runway's frame, a along, r to the right.
// Evaluate by elapsed simulation time, including on a replay seek. These
// are ground movements only. No route crosses a runway holding position.
type Point = [a: number, r: number];
export type TaxiPose = { a: number; r: number; heading: number }; // radians from +a toward +r
type Leg = { length: number; at: (distance: number) => TaxiPose };

function straight([a, r]: Point, [endA, endR]: Point): Leg {
  const length = Math.hypot(endA - a, endR - r);
  const heading = Math.atan2(endR - r, endA - a);
  return { length, at: d => ({ a: a + d * Math.cos(heading), r: r + d * Math.sin(heading), heading }) };
}

// Round each right-angle junction with a tangent quarter-circle. The
// aircraft slows for each turn and rolls to a stop on the final straight.
function route(radius: number, speeds: [first: number, last: number], start: Point, ...via: Point[]) {
  const legs: Leg[] = [];
  let from = start;
  for (let i = 0; i + 1 < via.length; i++) {
    const [a, r] = via[i];
    const [nextA, nextR] = via[i + 1];
    const da = Math.sign(a - from[0]), dr = Math.sign(r - from[1]);
    const na = Math.sign(nextA - a), nr = Math.sign(nextR - r);
    const entry: Point = [a - da * radius, r - dr * radius];
    const direction = da * nr - dr * na;
    const angle = Math.atan2(dr, da);
    legs.push(straight(from, entry), {
      length: Math.PI * radius / 2,
      at(d) {
        const heading = angle + direction * d / radius;
        return {
          a: entry[0] + radius * (na + direction * Math.sin(heading)),
          r: entry[1] + radius * (nr - direction * Math.cos(heading)),
          heading,
        };
      },
    });
    from = [a + na * radius, r + nr * radius];
  }
  legs.push(straight(from, via[via.length - 1]));

  // Each leg starts and ends at turn speed except the final stop.
  // Limit acceleration to 0.6 m/s², allowing for short apron straights.
  const turnSpeed = 4;
  const accel = 0.6;
  const phases: { end: number; start: number; at: (t: number) => TaxiPose }[] = [];
  let time = 0;
  legs.forEach((leg, i) => {
    const final = i === legs.length - 1;
    const endSpeed = final ? 0 : turnSpeed;
    const limit = i === 0 ? speeds[0] : final ? speeds[1] : turnSpeed;
    const peak = Math.min(limit, Math.sqrt(leg.length * accel + (turnSpeed ** 2 + endSpeed ** 2) / 2));
    const up = (peak - turnSpeed) / accel, down = (peak - endSpeed) / accel;
    const first = up * (turnSpeed + peak) / 2;
    const last = down * (endSpeed + peak) / 2;
    const cruise = (leg.length - first - last) / peak;
    const duration = up + cruise + down;
    phases.push({
      start: time, end: time + duration,
      at(t) {
        if (t < up) return leg.at(t * (turnSpeed + accel * t / 2));
        if (t < up + cruise) return leg.at(first + peak * (t - up));
        const left = duration - t;
        return leg.at(leg.length - left * (endSpeed + accel * left / 2));
      },
    });
    time += duration;
  });
  const end = legs[legs.length - 1];
  const at = (seconds: number): TaxiPose => {
    const t = Math.max(0, seconds);
    for (const phase of phases) if (t < phase.end) return phase.at(t - phase.start);
    return end.at(end.length);
  };
  // Paint the same arcs that the wheels follow.
  const bends = legs.filter((_, i) => i % 2 === 1).map(leg =>
    Array.from({ length: 13 }, (_, i): Point => {
      const { a, r } = leg.at(leg.length * i / 12);
      return [a, r];
    })
  );
  return { at, bends };
}

// A departure rounds the near link and holds short. Another leaves the
// apron and queues behind it. The arrival has already vacated the runway
// and is taxiing back to the last free stand.
export const WEB_TAXI_R = -200;
export const WEB_NEAR_LINK = 15;
export const WEB_DEPARTURE_STAND = 650;
export const WEB_ARRIVAL_STAND = 1330;
export const webTraffic = [
  route(32, [7, 4], [148, WEB_TAXI_R], [WEB_NEAR_LINK, WEB_TAXI_R], [WEB_NEAR_LINK, -137]),
  route(40, [6, 8], [WEB_DEPARTURE_STAND, -330], [WEB_DEPARTURE_STAND, WEB_TAXI_R], [112, WEB_TAXI_R]),
  route(36, [8, 4], [1520, WEB_TAXI_R], [WEB_ARRIVAL_STAND, WEB_TAXI_R], [WEB_ARRIVAL_STAND, -396]),
];

// Airport.cs has a longer apron and a separate taxilane. Its remote
// stand at z = 2020 is kept free for this arrival.
export const unityTraffic = [
  route(30, [7, 4], [103, -190], [-30, -190], [-30, -145]),
  route(40, [6, 8], [1150, -300], [1020, -300], [1020, -190], [85, -190]),
  route(45, [6, 4], [2230, -300], [2020, -300], [2020, -450.3]),
];
