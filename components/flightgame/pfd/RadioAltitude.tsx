// The radio height under the attitude sphere, after the A32NX PFD: below
// 2,500 ft, green, amber from 400 ft (DH + 100 with a DH), larger below
// 400 ft; "RA" in red with no reading. Over it, right of centre, the amber
// DH flag at the decision height (it flashes for its first 9 s).
import React from "react";

import { BAND_HALF_H, LOC_Y } from "./LsScales";
import { raReadout } from "./raReadout";
import { Txt } from "./prims";
import { COLORS, CX, CY, SPHERE_R } from "./theme";

// Measured from the A32NX PFD (its RA text sits 39 of its 158 units under
// the sphere's centre, the DH flag's baseline 32.5). Where the localizer
// scale is raised into the sphere's foot (phone portrait), its band covers
// that: the readout then sits just above the band.
const RA_Y = CY + SPHERE_R * 0.86;
const DH_ABOVE = 44;
const CLEAR = 44; // the readout's half height and a gap above the band

function RadioAltitude({
  k,
  raFt,
  dhFt,
  dhShow,
  locY = LOC_Y,
}: {
  k: number;
  raFt: number | null;
  dhFt?: number;
  dhShow: boolean;
  locY?: number;
}) {
  const r = raReadout(raFt, dhFt);
  const raY = locY < LOC_Y ? Math.min(RA_Y, locY - BAND_HALF_H - CLEAR) : RA_Y;
  const DH_Y = raY - DH_ABOVE;
  return (
    <>
      {r && (
        <Txt
          k={k}
          x={CX}
          y={raY}
          size={r.large ? 46 : 38}
          color={r.color === "green" ? COLORS.green : r.color === "amber" ? COLORS.amber : COLORS.red}
          align="center"
        >
          {r.text}
        </Txt>
      )}
      {dhShow && (
        <Txt k={k} x={CX + 30} y={DH_Y} size={46} color={COLORS.amber} align="right">
          DH
        </Txt>
      )}
    </>
  );
}

export default React.memo(RadioAltitude);
