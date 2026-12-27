// The Game controller page's picture of the controller: whether one is
// paired, the 3D model with what each control does, and under it what was
// last pressed (27 Dec 2026, the user). A finger or the mouse dragged over it
// turns it, a double tap turns it back (the user, the same day). Without 3D the words stay, and the
// page's lists say the rest.
import React, { useCallback, useMemo, useRef, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from "react-native-gesture-handler";
import { useReducedMotion } from "react-native-reanimated";

import { Dot } from "../../../ui/Ink";
import { lookStyles, useColorScheme, useLook } from "../../../ui/scheme";
import { SPACING } from "../../theme";
import { buttonName, type JoySetup, type Pad } from "../joystick";
import PadCanvas from "./PadCanvas";
import { AT_REST, dragged, GLIDE_S, homeOf, isTurned, keysOf, type PadLabel, padLabels, padLayout, type PadLive, padLive, shownPad, type Turn } from "./padModel";

export function PairedLine({ paired, title, detail }: { paired: boolean; title: string; detail?: string }) {
  const { HOME } = useLook();
  const styles = useStyles();
  return (
    <View style={styles.status} accessible accessibilityLiveRegion="polite" accessibilityLabel={detail ? `${title}. ${detail}` : title}>
      <View style={styles.dot}><Dot size={12} color={paired ? HOME.green : HOME.text3} /></View>
      <View style={styles.words}>
        <Text style={styles.title}>{title}</Text>
        {detail && <Text style={styles.detail}>{detail}</Text>}
      </View>
    </View>
  );
}

const TRIES = 3;

// A finger that starts up or down scrolls the page under it; across, it has
// the controller, and turns it every way until it lifts. A mouse has a wheel
// to scroll with: any drag of it turns.
const MOUSE = Platform.OS === "web" && typeof window !== "undefined" && !!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
const STARTS = MOUSE ? { minDistance: 3 } : { activeOffsetX: [-6, 6] as [number, number], failOffsetY: [-12, 12] as [number, number] };
// The web's word for it, which the gesture's own configuration must say: the
// GestureDetector's is forgotten whenever a gesture is made again.
const SCROLLS = { touchAction: "pan-y" as const };

function useTurning(scale: number) {
  const still = useReducedMotion();
  const [turn, setTurn] = useState<Turn & { held: boolean }>({ ...AT_REST, held: false });
  const last = useRef({ x: 0, y: 0 });
  const pan = usePanGesture(useMemo(() => ({
    runOnJS: true, ...STARTS, ...SCROLLS,
    onActivate: (e: { translationX: number; translationY: number }) => { last.current = { x: e.translationX, y: e.translationY }; },
    onUpdate: (e: { translationX: number; translationY: number }) => {
      const [dx, dy] = [e.translationX - last.current.x, e.translationY - last.current.y];
      last.current = { x: e.translationX, y: e.translationY };
      setTurn((t) => ({ ...dragged(t, dx, dy, scale), held: true }));
    },
    onDeactivate: (e: { velocityX: number; velocityY: number }) => {
      const on = still ? 0 : GLIDE_S;
      setTurn((t) => ({ ...dragged(t, e.velocityX * on, e.velocityY * on, scale), held: false }));
    },
  }), [scale, still]));
  const back = useTapGesture(useMemo(() => ({
    runOnJS: true, ...SCROLLS, numberOfTaps: 2, onActivate: () => setTurn((t) => ({ ...homeOf(t), held: still })),
  }), [still]));
  return { turn, gesture: useSimultaneousGestures(pan, back) };
}

// `paired`: iOS knows of one before anything on it is pressed.
export default function PadView({ own, pads, paired }: { own: JoySetup; pads: readonly Pad[]; paired: boolean }) {
  const styles = useStyles();
  const scheme = useColorScheme();
  const [width, setWidth] = useState(0);
  const [ready, setReady] = useState(false);
  // A 3D view that is lost (iOS takes one back from an app left in the
  // background) is made again, a few times at most.
  const [lost, setLost] = useState(0);
  const onReady = useCallback(async () => setReady(true), []);
  const onFailed = useCallback(async () => {
    setReady(false);
    setLost((n) => n + 1);
  }, []);
  const shown = useMemo(() => shownPad(own, pads), [own, pads]);
  // The same objects while nothing on it changes, for the web view's sake.
  const said = JSON.stringify(shown && { labels: padLabels(shown.setup, shown.pad), live: padLive(shown.pad) });
  const drawn = useMemo(() => JSON.parse(said) as { labels: PadLabel[]; live: PadLive } | null, [said]);
  const layout = padLayout(width, drawn?.labels ?? []);
  const { turn, gesture } = useTurning(layout.scale);
  if (!shown || !drawn || lost > TRIES) return null;

  const { labels, live } = drawn;
  const idle = live.pressed.filter((i) => !labels.some((l) => l.part === i || (l.press && l.part === (i === 10 ? "left" : i === 11 ? "right" : null))));
  return (
    <View onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
      {width > 0 && (
        <GestureDetector gesture={gesture}>
          <View style={{ height: layout.height, opacity: ready ? 1 : 0 }}>
            <View style={styles.clear} pointerEvents="none">
              <PadCanvas key={lost} width={width} labels={labels} live={live} keys={keysOf(shown.pad.id)} paired={paired || shown.live} turn={turn}
                scheme={scheme} onReady={onReady} onFailed={onFailed} dom={{ scrollEnabled: false, style: styles.clear }} />
            </View>
          </View>
        </GestureDetector>
      )}
      <Text style={styles.hint}>
        {idle.length > 0
          ? `${buttonName({ pad: shown.pad.id, index: idle[0] }, [shown.pad])} does nothing yet. Set it below.`
          : isTurned(turn) ? "Double tap the controller to turn it back."
            : `${shown.live ? "Press or move anything on it and watch it here." : "What each control will do."} Drag to turn it.`}
      </Text>
    </View>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  status: { flexDirection: "row", gap: SPACING.md },
  dot: { height: 26, justifyContent: "center" },
  words: { flex: 1, gap: 4 },
  title: { color: HOME.text, fontSize: 20, lineHeight: 26, fontWeight: "600" },
  detail: { color: HOME.text2, fontSize: 15, lineHeight: 20 },
  clear: { flex: 1, backgroundColor: "transparent" },
  hint: { color: INK.text2, fontSize: 15, lineHeight: 20, textAlign: "center", marginTop: SPACING.md },
}));
