// An order's button on the web and Android: the app's own pill, its tap
// taken by the gesture handler, so that an order goes through while a thumb
// holds the stick or the rudder (a browser makes no click of a second
// finger's tap, and on Android the stick's gesture takes the screen's other
// touches). iOS has SwiftUI's (OrderButton.ios.tsx).
import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { View } from "react-native";
import { GestureDetector, useTapGesture } from "react-native-gesture-handler";

import { PillButton } from "@/components/ui/Ink";
import type { PillButtonProps } from "@/components/ui/Buttons.types";

// One finger's tap comes twice, as the gesture and as the browser's click:
// the second this soon after is the same one.
const TWICE_MS = 300;

export default function OrderButton({ onPress, ...pill }: PillButtonProps) {
  const latest = useRef(onPress);
  useEffect(() => {
    latest.current = onPress;
  });
  const last = useRef(0);
  const press = useCallback(() => {
    const now = Date.now();
    if (now - last.current < TWICE_MS) return;
    last.current = now;
    latest.current();
  }, []);
  const enabled = !pill.disabled;
  const tap = useTapGesture(useMemo(() => ({ runOnJS: true, enabled, maxDuration: 3000, onActivate: press }), [enabled, press]));
  return (
    <GestureDetector gesture={tap}>
      <View>
        <PillButton {...pill} onPress={press} />
      </View>
    </GestureDetector>
  );
}
