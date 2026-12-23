// The joystick's setup (23 Dec 2026, the user: "control it with my joystick
// in my computer"), a modal sheet from Settings and from the game's bar,
// the game waiting under it: what each axis and button does, with its
// reading live, each set by moving or pressing it. The web version only:
// the browser reads the joystick (controls/gamepads.ts).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { gamepadsHere, readPads } from "@/components/flightgame/controls/gamepads";
import {
  ACTIONS, assignAxis, assignButton, AXES, learnAxis, learnButton, NO_SETUP, padName, readFrame, resolveSetup,
  type JoyAction, type JoyAxis, type Pad,
} from "@/components/flightgame/controls/joystick";
import { joystickStore } from "@/components/flightgame/controls/joystickStore";
import { HOME, INK, SPACING } from "@/components/flightgame/theme";
import { Card, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import { TextLink } from "@/components/ui/Ink";

const AXIS_WORDS: Record<JoyAxis, { title: string; ask: string; ends: [string, string] }> = {
  roll: { title: "Roll", ask: "Move the stick fully right.", ends: ["Left", "Right"] },
  pitch: { title: "Pitch", ask: "Pull the stick fully back.", ends: ["Push", "Pull"] },
  thrust: { title: "Thrust levers", ask: "From idle, push the lever fully forward.", ends: ["Idle", "TOGA"] },
  rudder: { title: "Rudder", ask: "Twist fully right, or push the right pedal.", ends: ["Left", "Right"] },
};
const ACTION_WORDS: Record<JoyAction, string> = {
  disconnect: "Autopilot disconnect",
  brakes: "Brakes, while held",
  reverse: "Max reverse, while held",
  flapsMore: "Flaps, one step out",
  flapsLess: "Flaps, one step in",
  gear: "Landing gear up or down",
  speedbrake: "Speedbrake: half, full, in",
  arm: "Ground spoilers armed",
  thrustUp: "Thrust up, while held",
  thrustDown: "Thrust down, while held",
};
const NO_PADS: Pad[] = [];
const same = (a: Pad[], b: Pad[]) => JSON.stringify(a) === JSON.stringify(b);

type Asking = { kind: "axis"; of: JoyAxis } | { kind: "button"; of: JoyAction };

export default function JoystickScreen() {
  const router = useRouter();
  const own = joystickStore.use() ?? NO_SETUP;
  const [pads, setPads] = useState<Pad[]>(NO_PADS);
  const [asking, setAsking] = useState<Asking | null>(null);
  // The devices as they were when it asked; one that wakes later, as it woke.
  const from = useRef<Pad[]>(NO_PADS);
  const ask = (a: Asking | null) => {
    from.current = readPads();
    setAsking(a);
  };

  useEffect(() => {
    if (!gamepadsHere) return;
    let frame = 0;
    const read = () => {
      frame = requestAnimationFrame(read);
      const now = readPads();
      setPads((p) => (same(p, now) ? p : now));
      if (!asking) return;
      for (const p of now) if (!from.current.some((b) => b.id === p.id)) from.current = [...from.current, p];
      const setup = joystickStore.get();
      if (asking.kind === "axis") {
        const bind = learnAxis(from.current, now);
        if (!bind) return;
        joystickStore.set(assignAxis(setup, asking.of, bind));
      } else {
        const bind = learnButton(from.current, now);
        if (!bind) return;
        joystickStore.set(assignButton(setup, asking.of, bind));
      }
      setAsking(null);
    };
    frame = requestAnimationFrame(read);
    return () => cancelAnimationFrame(frame);
  }, [asking]);

  const setup = useMemo(() => resolveSetup(own, pads), [own, pads]);
  const reading = readFrame(setup, pads);
  const close = () => (router.canGoBack() ? router.back() : router.replace("/home"));

  return (
    <Sheet title="Joystick" modal onClose={close}>
      <Text style={styles.lead} accessibilityLiveRegion="polite">
        {!gamepadsHere
          ? "This works in a browser on a computer, at runway35.com."
          : pads.length === 0
            ? "Plug it in, then press any button on it. The browser shows it only after a press."
            : `Connected: ${pads.map((p) => padName(p.id)).join(", ")}`}
      </Text>
      {pads.length > 0 && (
        <>
          <Text style={styles.note}>
            Move each control and watch its bar. If one is wrong, choose Set and move it as asked. In flight, the thrust lever takes over once you move it.
          </Text>
          <SectionLabel>Controls</SectionLabel>
          <Card>
            {AXES.map((a, i) => {
              const words = AXIS_WORDS[a];
              const bind = setup.axes[a];
              const on = asking?.kind === "axis" && asking.of === a;
              return (
                <View key={a} style={[styles.row, i > 0 && styles.separator]}>
                  <View style={styles.text}>
                    <Text style={styles.title}>{words.title}</Text>
                    {on ? <Text style={styles.ask} accessibilityLiveRegion="assertive">{words.ask}</Text>
                      : bind ? <Bar value={reading.axes[a]} fromLeft={a === "thrust"} ends={words.ends} />
                      : <Text style={styles.detail}>Not set</Text>}
                  </View>
                  {!on && bind && (
                    <TextLink title="Reverse" accessibilityLabel={`Reverse ${words.title}`} onPress={() => joystickStore.set(assignAxis(own, a, { ...bind, flip: !bind.flip }))} />
                  )}
                  <TextLink strong tint={INK.sky} title={on ? "Cancel" : "Set"} accessibilityLabel={`${on ? "Cancel" : "Set"} ${words.title}`}
                    onPress={() => ask(on ? null : { kind: "axis", of: a })} />
                </View>
              );
            })}
          </Card>
          <SectionLabel>Buttons</SectionLabel>
          <Card>
            {ACTIONS.map((a, i) => {
              const bind = setup.buttons[a];
              const on = asking?.kind === "button" && asking.of === a;
              const pressed = reading.buttons[a];
              return (
                <View key={a} style={[styles.row, i > 0 && styles.separator]}>
                  <View style={styles.text}>
                    <Text style={styles.title}>{ACTION_WORDS[a]}</Text>
                    <Text style={on ? styles.ask : [styles.detail, pressed && styles.pressed]} accessibilityLiveRegion={on ? "assertive" : "none"}>
                      {on ? "Press the button to use." : bind ? `Button ${bind.index + 1}${pressed ? ", pressed" : ""}` : "Not set"}
                    </Text>
                  </View>
                  {!on && bind && (
                    <TextLink title="Clear" accessibilityLabel={`Clear ${ACTION_WORDS[a]}`} onPress={() => joystickStore.set(assignButton(own, a, null))} />
                  )}
                  <TextLink strong tint={INK.sky} title={on ? "Cancel" : "Set"} accessibilityLabel={`${on ? "Cancel" : "Set"} ${ACTION_WORDS[a]}`}
                    onPress={() => ask(on ? null : { kind: "button", of: a })} />
                </View>
              );
            })}
          </Card>
          <TextLink title="Back to the standard setup" onPress={() => joystickStore.set(NO_SETUP)} style={styles.reset} />
        </>
      )}
    </Sheet>
  );
}

// An axis's reading: from the middle, or from the left for a lever.
function Bar({ value, fromLeft, ends }: { value: number | null; fromLeft: boolean; ends: [string, string] }) {
  const at = ((value ?? (fromLeft ? -1 : 0)) + 1) * 50; // % along
  const start = fromLeft ? 0 : 50;
  return (
    <View style={styles.bar}>
      <Text style={styles.end}>{ends[0]}</Text>
      <View style={styles.track}>
        <View style={[styles.fill, { left: `${Math.min(at, start)}%`, width: `${Math.abs(at - start)}%` }]} />
        <View style={[styles.mark, { left: `${at}%` }]} />
      </View>
      <Text style={styles.end}>{ends[1]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  lead: { color: HOME.text, fontSize: 17, lineHeight: 24 },
  note: { color: HOME.text2, fontSize: 15, lineHeight: 20 },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.lg, minHeight: 72, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md },
  separator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: HOME.edge },
  text: { flex: 1, gap: 4 },
  title: { color: HOME.text, fontSize: 17, fontWeight: "500" },
  detail: { color: HOME.text2, fontSize: 15, lineHeight: 20 },
  ask: { color: INK.sky, fontSize: 15, lineHeight: 20 },
  pressed: { color: HOME.text },
  bar: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, minHeight: 20 },
  end: { color: HOME.text2, fontSize: 13, minWidth: 34 },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: INK.raised },
  fill: { position: "absolute", top: 0, bottom: 0, borderRadius: 3, backgroundColor: INK.sky },
  mark: { position: "absolute", top: -4, width: 4, height: 14, marginLeft: -2, borderRadius: 2, backgroundColor: HOME.text },
  reset: { alignSelf: "center", marginTop: SPACING.md },
});
