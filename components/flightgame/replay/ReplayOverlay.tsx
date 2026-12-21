// The landing's replay over the debrief (11 Dec 2026, the user): the
// picture (ReplayCanvas), full screen, with Play again and Done at its foot.
// The picture takes the touches (a drag turns its camera); the buttons' row
// only where its buttons are.
import React, { useCallback, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import type { EdgeInsets } from "react-native-safe-area-context";

import { gameAircraftStore } from "@/components/aircraft/store";
import type { OutsideWeather } from "@/components/flightgame/outside/scene";
import { INK, SPACING } from "@/components/flightgame/theme";
import { PillButton } from "@/components/ui/Ink";
import type { ReplayTrack } from "@/sim/game/replay";

import { shareClip } from "@/components/community/files";
import { shareInvite } from "@/components/community/share";
import { type Invite } from "@/components/community/invite";
import ReplayCanvas from "./ReplayCanvas";

const SHORT_H = 500;
const SHORT_BUTTON_W = 132;

export default function ReplayOverlay({
  track,
  ghost,
  score,
  invite,
  replyTo,
  weather,
  insets,
  onClose,
}: {
  track: ReplayTrack;
  ghost?: ReplayTrack | null;
  score?: number;
  invite?: Invite;
  replyTo?: Invite; // a friendly match's: the invitation it answers
  weather: OutsideWeather;
  insets: EdgeInsets;
  onClose: () => void;
}) {
  const [aircraft] = useState(gameAircraftStore.get);
  const [run, setRun] = useState(0);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const onReady = useCallback(async () => setState("ready"), []);
  const onFailed = useCallback(async () => setState("failed"), []);
  const foot = Math.max(insets.bottom, SPACING.lg);
  // A phone's landscape: the figures beside the buttons, not over them, so
  // the runway under the wheels stays in view.
  const short = useWindowDimensions().height < SHORT_H;
  return (
    <View style={styles.fill} accessibilityViewIsModal>
      {state !== "failed" && (
        <View style={StyleSheet.absoluteFill}>
          <ReplayCanvas
            aircraft={aircraft}
            track={track}
            ghost={ghost ?? null}
            result={score === undefined ? "Touchdown" : score + "/100" + (invite ? " · " + invite.target.g.toFixed(2) + " g" : "")}
            onExport={shareClip}
            canInvite={!!invite}
            onInvite={async () => invite ? shareInvite(invite, replyTo) : ""}
            weather={weather}
            run={run}
            foot={short ? foot : foot + INK.pillHeightSmall + SPACING.xl}
            row={short ? 2 * SHORT_BUTTON_W + SPACING.sm + SPACING.xl : 0}
            top={insets.top + SPACING.lg}
            side={Math.max(insets.left, insets.right) + SPACING.lg}
            onReady={onReady}
            onFailed={onFailed}
            dom={{ scrollEnabled: false, style: styles.web }}
          />
        </View>
      )}
      {state !== "ready" && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.wait]}>
          {state === "loading" ? <ActivityIndicator color={INK.text} /> : <Text style={styles.waitText}>The replay could not be drawn on this device.</Text>}
        </View>
      )}
      <View pointerEvents="box-none" style={[styles.foot, short && styles.footShort, { paddingBottom: foot, paddingLeft: insets.left + SPACING.lg, paddingRight: insets.right + SPACING.lg }]}>
        <PillButton small dark title="Play again" disabled={state !== "ready"} onPress={() => setRun((r) => r + 1)} style={short ? styles.buttonShort : styles.button} />
        <PillButton small title="Done" accessibilityLabel="Back to the debrief" onPress={onClose} style={short ? styles.buttonShort : styles.button} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFill,
    backgroundColor: INK.bg,
    ...(Platform.OS === "web" ? { zIndex: 10 } : {}),
  },
  web: {
    flex: 1,
    backgroundColor: INK.bg,
  },
  wait: {
    alignItems: "center",
    justifyContent: "center",
    padding: SPACING.xl,
    backgroundColor: INK.bg,
  },
  waitText: {
    color: INK.text2,
    fontSize: 17,
    textAlign: "center",
  },
  foot: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: SPACING.sm,
  },
  footShort: {
    justifyContent: "flex-end",
  },
  buttonShort: {
    width: SHORT_BUTTON_W,
  },
  button: {
    flex: 1,
    maxWidth: 256,
  },
});
