// The Game controller page's picture of the controller: whether one is
// paired, the 3D model with what each control does, and under it what was
// last pressed (27 Dec 2026, the user). Without 3D the words stay, and the
// page's lists say the rest.
import React, { useCallback, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Dot } from "../../../ui/Ink";
import { lookStyles, useColorScheme, useLook } from "../../../ui/scheme";
import { SPACING } from "../../theme";
import { buttonName, type JoySetup, type Pad } from "../joystick";
import PadCanvas from "./PadCanvas";
import { keysOf, type PadLabel, padLabels, padLayout, type PadLive, padLive, shownPad } from "./padModel";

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
  if (!shown || !drawn || lost > TRIES) return null;

  const { labels, live } = drawn;
  const idle = live.pressed.filter((i) => !labels.some((l) => l.part === i || (l.press && l.part === (i === 10 ? "left" : i === 11 ? "right" : null))));
  return (
    <View onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
      {width > 0 && (
        <View style={{ height: padLayout(width, labels).height, opacity: ready ? 1 : 0 }} pointerEvents="none">
          <PadCanvas key={lost} width={width} labels={labels} live={live} keys={keysOf(shown.pad.id)} paired={paired || shown.live} scheme={scheme}
            onReady={onReady} onFailed={onFailed} dom={{ scrollEnabled: false, style: styles.clear }} />
        </View>
      )}
      <Text style={styles.hint}>
        {idle.length > 0
          ? `${buttonName({ pad: shown.pad.id, index: idle[0] }, [shown.pad])} does nothing yet. Set it below.`
          : shown.live ? "Press or move anything on it and watch it here." : "What each control will do."}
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
