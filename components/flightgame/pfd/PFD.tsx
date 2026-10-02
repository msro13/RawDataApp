import React from "react";
import { StyleSheet, Text, View } from "react-native";

import AltitudeTape from "./AltitudeTape";
import AttitudeIndicator from "./AttitudeIndicator";
import HeadingTape from "./HeadingTape";
import SpeedTape from "./SpeedTape";
import VSI from "./VSI";
import { A350_900 } from "@/sim/aircraft/profiles/a350-900";

export type PFDData = {
  iasKt: number;
  altFt: number;
  vsFpm: number;
  headingDeg: number;
  pitchDeg: number;
  bankDeg: number;
  thrustPct: number;
  n1Pct: number;
  thrustLever: number; // 0..1
  stalled: boolean;
  onGround: boolean;
  crashed: boolean;
  thrustLock: "NONE" | "A.FLOOR" | "TOGA LK";
  speedBrakes: boolean;
  lowEnergy: boolean;
  vlsKt?: number;
  vAlphaProtKt?: number;
  vAlphaMaxKt?: number;
  vmaxKt?: number;
  locNorm?: number;
  gsNorm?: number;
  locValid?: boolean;
  gsValid?: boolean;
  fpaDeg?: number;
  birdTrackDeg?: number;
  ilsDmeNm?: number;
};

type Props = {
  width: number;
  height: number;
  data: PFDData;
};

const FMA_H = 68;
const HDG_H = 50;
const SPD_W = 64;
const ALT_W = 72;
const VSI_W = 44;

export default function PFD({ width, height, data }: Props) {
  const bodyH = Math.max(0, height - FMA_H);
  const adiH = Math.max(0, bodyH - HDG_H);
  const adiW = Math.max(0, width - SPD_W - ALT_W - VSI_W);

  return (
    <View style={[styles.container, { width, height }]}>
      <View style={[styles.fmaRow, { height: FMA_H }]}>
        {/* No autopilot or autothrust is simulated, so only real modes show. */}
        <View style={styles.fmaCol}>
          {data.thrustLock !== "NONE" ? (
            <View style={[styles.fmaBox, { borderColor: "#ffb300" }]}>
              <Text style={[styles.fmaText, { color: "#00ff00" }]}>
                {data.thrustLock}
              </Text>
            </View>
          ) : data.thrustLever >= 1 ? (
            <View style={styles.fmaBox}>
              <Text style={[styles.fmaText, { color: "#ffffff" }]}>MAN TOGA</Text>
            </View>
          ) : data.thrustLever === A350_900.leverMct ? (
            <View style={styles.fmaBox}>
              <Text style={[styles.fmaText, { color: "#ffffff" }]}>MAN MCT</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.fmaDivider} />
        <View style={styles.fmaCol}>
          <Text style={[styles.fmaText, { color: "#ffffff" }]}>N1</Text>
          <Text style={[styles.fmaText, { color: "#00ff00" }]}>
            {Math.round(data.n1Pct)}%
          </Text>
        </View>
        <View style={styles.fmaDivider} />
        <View style={styles.fmaCol} />
        <View style={styles.fmaDivider} />
        <View style={styles.fmaCol}>
          <View style={{flexDirection: 'row'}}>
            <Text style={[styles.fmaText, {color: '#cccccc'}]}>BARO </Text>
            <Text style={[styles.fmaText, {color: '#00ffff'}]}>528</Text>
          </View>
        </View>
        <View style={styles.fmaDivider} />
        <View style={styles.fmaCol}>
          {data.speedBrakes && (
            <Text style={[styles.fmaText, { color: "#ffb300" }]}>SPD BRK</Text>
          )}
        </View>
      </View>

      <View style={[styles.body, { height: bodyH }]}>
        <SpeedTape
          iasKt={data.iasKt}
          width={SPD_W}
          height={bodyH}
          vlsKt={data.vlsKt}
          vAlphaProtKt={data.vAlphaProtKt}
          vAlphaMaxKt={data.vAlphaMaxKt}
          vmaxKt={data.vmaxKt}
        />
        <View style={{ width: adiW, height: bodyH }}>
          <AttitudeIndicator
            pitchDeg={data.pitchDeg}
            bankDeg={data.bankDeg}
            locNorm={data.locNorm}
            gsNorm={data.gsNorm}
            locValid={data.locValid}
            gsValid={data.gsValid}
            fpaDeg={data.fpaDeg}
            birdTrackDeg={data.birdTrackDeg}
            ilsDmeNm={data.ilsDmeNm}
            width={adiW}
            height={adiH}
          />
          <HeadingTape
            headingDeg={data.headingDeg}
            width={adiW}
            height={HDG_H}
          />
          {data.stalled && (
            <View style={styles.stallBanner}>
              <Text style={styles.stallText}>STALL</Text>
            </View>
          )}
          {data.lowEnergy && !data.stalled && (
            <View style={styles.lowEnergyBanner}>
              <Text style={styles.lowEnergyText}>SPEED SPEED SPEED</Text>
            </View>
          )}
          {data.onGround && !data.crashed && (
            <View style={styles.groundBanner}>
              <Text style={styles.groundText}>GROUND</Text>
            </View>
          )}
          {data.crashed && (
            <View style={styles.crashBanner}>
              <Text style={styles.crashText}>CRASH</Text>
              <Text style={styles.crashHint}>press ⟲ to restart</Text>
            </View>
          )}
        </View>
        <AltitudeTape altFt={data.altFt} width={ALT_W} height={bodyH} />
        <VSI vsFpm={data.vsFpm} altFt={data.altFt} width={VSI_W} height={bodyH} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#000",
    overflow: "hidden",
  },
  fmaRow: {
    flexDirection: "row",
    alignItems: "stretch",
    paddingHorizontal: 0,
  },
  fmaCol: {
    flex: 1,
    alignItems: "center",
    paddingTop: 4,
  },
  fmaDivider: {
    width: 1,
    backgroundColor: "rgba(255,255,255,0.3)",
    marginVertical: 4,
  },
  fmaText: {
    fontSize: 16,
    fontFamily: "Courier",
    lineHeight: 20,
  },
  fmaBox: {
    borderWidth: 1,
    borderColor: "#ffffff",
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  body: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  stallBanner: {
    position: "absolute",
    top: 12,
    alignSelf: "center",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 2,
    borderColor: "#ff1744",
    backgroundColor: "rgba(0,0,0,0.5)",
    left: "50%",
    marginLeft: -40,
    width: 80,
    alignItems: "center",
  },
  stallText: {
    color: "#ff1744",
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 2,
  },
  lowEnergyBanner: {
    position: "absolute",
    bottom: 64,
    left: "50%",
    marginLeft: -90,
    width: 180,
    alignItems: "center",
    paddingVertical: 3,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  lowEnergyText: {
    color: "#ffb300",
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 1,
  },
  groundBanner: {
    position: "absolute",
    bottom: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 2,
    borderColor: "#ffb300",
    backgroundColor: "rgba(0,0,0,0.5)",
    left: "50%",
    marginLeft: -50,
    width: 100,
    alignItems: "center",
  },
  crashBanner: {
    position: "absolute",
    top: "40%",
    left: "50%",
    marginLeft: -90,
    width: 180,
    paddingVertical: 8,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#ff1744",
    backgroundColor: "rgba(0,0,0,0.75)",
  },
  crashText: {
    color: "#ff1744",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: 4,
  },
  crashHint: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    marginTop: 2,
  },
  groundText: {
    color: "#ffb300",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 2,
  },
});
