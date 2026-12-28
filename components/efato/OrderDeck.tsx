// The orders of the engine failure practice, always at hand (display.ts's
// deckOf): the gear and the flaps, the AP, ATC, the ECAM, the level-off and
// the climb. While the pilot monitoring waits for a yes or a no, the two
// answers take the last row. Coached, a ring goes round the one that is due.
import React from "react";
import { StyleSheet, View } from "react-native";

import { detent } from "@/components/flightgame/haptics";
import { sameProps } from "@/components/flightgame/pfd/prims";
import { UI } from "@/components/flightgame/theme";
import type { Tap } from "@/sim/efato/game";

import type { DeckButton } from "./display";
import { GAP } from "./layout";
import OrderButton from "./OrderButton";

type Props = {
  width: number;
  height: number;
  tall: boolean; // a narrow column, two across (landscape)
  buttons: readonly DeckButton[];
  answers: readonly DeckButton[] | null;
  target: Tap | null;
  onTap: (t: Tap) => void;
};

function OrderDeck({ width, height, tall, buttons, answers, target, onTap }: Props) {
  const [lever, ap, atc, ecam, vertical] = buttons;
  const rows = tall ? [[lever, ap], [atc, vertical], [ecam]] : [[lever, ap, atc], [ecam, vertical]];
  // Keep STOP reachable during a guarded confirmation or damage check.
  if (answers) {
    if (ecam.tap === "STOP_ECAM") {
      if (tall) rows[1] = [atc, ecam];
      else rows[0] = [lever, ap, ecam];
    }
    rows[rows.length - 1] = [...answers];
  }
  const h = (height - (rows.length - 1) * GAP) / rows.length;
  return (
    <View style={[styles.deck, { width, height }]}>
      {rows.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((b) => {
            const answer = answers !== null && i === rows.length - 1;
            return (
              <View key={b.tap} style={[styles.cell, { height: h, borderRadius: h / 2 }, target === b.tap && styles.due]}>
                <OrderButton
                  small
                  dark={!(b.on || answer)}
                  disabled={b.off}
                  text={tall ? "footnote" : "subheadline"}
                  title={b.title}
                  onPress={() => {
                    detent();
                    onTap(b.tap);
                  }}
                  style={[styles.button, tall && styles.narrow, { height: h - 4, borderRadius: (h - 4) / 2 }]}
                />
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  deck: {
    gap: GAP,
  },
  row: {
    flexDirection: "row",
    gap: GAP,
  },
  cell: {
    flex: 1,
    padding: 2,
  },
  due: {
    backgroundColor: UI.coach,
  },
  button: {
    paddingHorizontal: 6,
  },
  narrow: {
    paddingHorizontal: 1,
  },
});

export default React.memo(OrderDeck, sameProps);
