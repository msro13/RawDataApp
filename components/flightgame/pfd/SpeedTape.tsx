import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

type Props = {
  iasKt: number;
  width: number;
  height: number;
  // Characteristic speeds (CAS, kt); bands are drawn on the right edge.
  vlsKt?: number;
  vAlphaProtKt?: number;
  vAlphaMaxKt?: number;
  vmaxKt?: number;
};

const PX_PER_KT = 4;
const MAJOR_EVERY = 10;
const LABEL_EVERY = 20;
const VISIBLE_KT = 60; // ± half-range rendered around current speed

const BAND_W = 6;
const STRIPE_PX = 8;

// A vertical strip on the tape's right edge between two speeds, optionally
// striped (Airbus barber-pole style).
function Band({
  from,
  to,
  ias,
  height,
  color,
  stripe,
}: {
  from: number;
  to: number;
  ias: number;
  height: number;
  color: string;
  stripe?: string;
}) {
  const yOf = (v: number) => height / 2 - (v - ias) * PX_PER_KT;
  const top = Math.max(0, Math.min(yOf(from), yOf(to)));
  const bottom = Math.min(height, Math.max(yOf(from), yOf(to)));
  if (bottom <= top) return null;
  const stripes = stripe
    ? Array.from({ length: Math.ceil((bottom - top) / (STRIPE_PX * 2)) })
    : [];
  return (
    <View
      style={[styles.band, { top, height: bottom - top, backgroundColor: color }]}
    >
      {stripes.map((_, k) => (
        <View
          key={k}
          style={{
            position: "absolute",
            top: k * STRIPE_PX * 2,
            left: 0,
            right: 0,
            height: STRIPE_PX,
            backgroundColor: stripe,
          }}
        />
      ))}
    </View>
  );
}

export default function SpeedTape({
  iasKt,
  width,
  height,
  vlsKt,
  vAlphaProtKt,
  vAlphaMaxKt,
  vmaxKt,
}: Props) {
  const ias = Math.max(0, iasKt);
  const ticks = useMemo(() => {
    const lo = Math.floor((ias - VISIBLE_KT) / MAJOR_EVERY) * MAJOR_EVERY;
    const hi = Math.ceil((ias + VISIBLE_KT) / MAJOR_EVERY) * MAJOR_EVERY;
    const out: number[] = [];
    for (let v = Math.max(0, lo); v <= hi; v += MAJOR_EVERY) out.push(v);
    return out;
  }, [ias]);

  return (
    <View style={[styles.wrap, { width, height }]}>
      <View style={styles.track}>
        {ticks.map((v) => {
          const offset = (v - ias) * PX_PER_KT;
          const isLabel = v % LABEL_EVERY === 0;
          return (
            <View
              key={v}
              style={[
                styles.tickRow,
                {
                  top: height / 2 - offset - 8,
                  opacity: v === 0 ? 0.4 : 1,
                },
              ]}
            >
              {isLabel && <Text style={styles.label}>{v.toString().padStart(3, "0")}</Text>}
              <View
                style={[
                  styles.tick,
                  { width: isLabel ? 10 : 6 },
                ]}
              />
            </View>
          );
        })}
      </View>
      {vmaxKt !== undefined && (
        <Band from={vmaxKt} to={vmaxKt + 1000} ias={ias} height={height} color="#ff1744" stripe="#000" />
      )}
      {vlsKt !== undefined && vAlphaProtKt !== undefined && (
        <Band from={vAlphaProtKt} to={vlsKt} ias={ias} height={height} color="#ffb300" />
      )}
      {vAlphaProtKt !== undefined && vAlphaMaxKt !== undefined && (
        <Band from={vAlphaMaxKt} to={vAlphaProtKt} ias={ias} height={height} color="#ffb300" stripe="#000" />
      )}
      {vAlphaMaxKt !== undefined && (
        <Band from={0} to={vAlphaMaxKt} ias={ias} height={height} color="#ff1744" />
      )}
      <View style={styles.center} pointerEvents="none">
        <View style={styles.readoutWrapper}>
          <View style={styles.readout}>
            <Text style={styles.readoutText}>{Math.round(ias).toString().padStart(3, "0")}</Text>
          </View>
          <View style={styles.pointer} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: "hidden",
    backgroundColor: "rgba(65,70,100,0.85)",
  },
  track: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  band: {
    position: "absolute",
    right: 0,
    width: BAND_W,
    overflow: "hidden",
  },
  tickRow: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  tick: {
    height: 2,
    backgroundColor: "#ffffff",
    marginLeft: 4,
  },
  label: {
    marginLeft: 4,
    color: "#ffffff",
    fontSize: 12,
    fontFamily: "Courier",
    fontWeight: "700",
  },
  center: {
    position: "absolute",
    top: "50%",
    right: 0,
    marginTop: -16,
  },
  readoutWrapper: {
    flexDirection: "row",
    alignItems: "center",
  },
  readout: {
    backgroundColor: "#000",
    borderWidth: 2,
    borderColor: "#ffe600",
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  readoutText: {
    color: "#00ff00",
    fontSize: 16,
    fontWeight: "800",
    fontFamily: "Courier",
  },
  pointer: {
    width: 0,
    height: 0,
    borderTopWidth: 6,
    borderBottomWidth: 6,
    borderLeftWidth: 8,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderLeftColor: "#ffe600",
  },
});
