// One SwiftUI button (Expo UI), under every button of the app on iOS (21 Dec
// 2026, the user: "Make sure we always use native components"): the
// system's styles, prominent, bordered and borderless, and Liquid Glass over
// a picture (the system's blur material before iOS 26). iOS files only: the
// screens take it through components/ui/Ink.
//
// Its room is React Native's: a box with the same words, unseen, gives the
// button its natural width, and `style` places it as any view; the SwiftUI
// button then fills the box, so no layout waits for SwiftUI's measure.
import React, { memo, useCallback, useEffect, useRef } from "react";
import { StyleSheet, Text as RNText, View, type StyleProp, type ViewStyle } from "react-native";
import { Button, HStack, Host, Image, ProgressView, Text } from "@expo/ui/swift-ui";
import {
  accessibilityAddTraits,
  accessibilityLabel,
  background,
  buttonBorderShape,
  buttonStyle,
  contentShape,
  controlSize,
  disabled as disabledIf,
  font,
  foregroundStyle,
  frame,
  glassEffect,
  lineLimit,
  minimumScaleFactor,
  multilineTextAlignment,
  padding,
  shapes,
  tint as tintWith,
} from "@expo/ui/swift-ui/modifiers";
import * as Haptics from "expo-haptics";
import type { SFSymbol } from "expo-symbols";

import { useColorScheme, useLook } from "@/components/ui/scheme";
import { TEXT, type TextSize } from "@/components/ui/Buttons.types";
import { liquidGlass } from "@/components/ios/Glass";

const GAP = 6; // between the symbol and the words

export type NativeButtonProps = {
  title?: string;
  symbol?: SFSymbol; // before the words, or alone
  trailing?: SFSymbol; // after the words
  look?: "prominent" | "bordered" | "borderless" | "glass";
  fill?: string; // a prominent or a glass button's colour
  color?: string; // the words' and the symbol's
  text?: TextSize;
  weight?: "regular" | "medium" | "semibold" | "bold";
  symbolSize?: number;
  round?: boolean; // a circle, in place of a capsule
  wrap?: boolean; // the words may take more than one line
  busy?: boolean; // the system's spinner in the symbol's place
  selected?: boolean;
  disabled?: boolean;
  haptic?: boolean;
  // Touched this far outside its box as well (glass and borderless ones).
  slop?: { x: number; y: number };
  label?: string; // for VoiceOver, where the words do not say it
  style?: StyleProp<ViewStyle>; // its place and its size
  onPress: () => void;
};

export function NativeButton({ style, onPress, slop, ...face }: NativeButtonProps) {
  const { title, symbol, trailing, busy, wrap, text = "body", symbolSize = TEXT[text] } = face;
  // The latest handler behind one that never changes, so that a screen drawn
  // many times a second (the flight's) sends SwiftUI nothing new.
  const latest = useRef(onPress);
  useEffect(() => {
    latest.current = onPress;
  });
  const press = useCallback(() => latest.current(), []);
  return (
    <View style={[styles.box, style]}>
      <View style={styles.sizer} pointerEvents="none" accessibilityElementsHidden>
        {symbol || busy ? <View style={{ width: symbolSize * 1.15 }} /> : null}
        {title ? (
          <RNText style={[styles.words, { fontSize: TEXT[text] }]} numberOfLines={wrap ? undefined : 1}>
            {title}
          </RNText>
        ) : null}
        {trailing ? <View style={{ width: symbolSize * 1.15 }} /> : null}
      </View>
      <Face {...face} slopX={slop?.x ?? 0} slopY={slop?.y ?? 0} onPress={press} />
    </View>
  );
}

type FaceProps = Omit<NativeButtonProps, "style" | "slop"> & { slopX: number; slopY: number };

const Face = memo(function Face({
  title,
  symbol,
  trailing,
  look = "bordered",
  fill,
  color: own,
  text = "body",
  weight = "semibold",
  symbolSize = TEXT[text],
  round,
  wrap,
  busy,
  selected,
  disabled = false,
  haptic,
  slopX,
  slopY,
  label,
  onPress,
}: FaceProps) {
  const { INK } = useLook();
  const scheme = useColorScheme();
  const color = own ?? INK.text;
  const shape = round ? shapes.circle() : shapes.capsule();
  const glass = look === "glass";
  const content = [
    frame({ maxWidth: Infinity, maxHeight: Infinity }),
    foregroundStyle(disabled ? INK.text3 : color),
    ...(glass
      ? liquidGlass
        ? [glassEffect({ glass: { variant: "regular", interactive: true, tint: fill }, shape: round ? "circle" : "capsule" })]
        : [background(fill ?? { type: "material", material: "thin" }, shape)]
      : []),
    // What is touched: the whole box and the slop round it, not the words alone.
    ...(glass || look === "borderless" ? [padding({ horizontal: slopX, vertical: slopY }), contentShape(shapes.rectangle())] : []),
  ];
  const words = [
    font({ textStyle: text, weight }),
    minimumScaleFactor(0.7),
    ...(wrap ? [multilineTextAlignment("center" as const)] : [lineLimit(1)]),
  ];
  return (
    <Host
      colorScheme={scheme}
      alignment="center"
      ignoreSafeArea="all"
      style={{ position: "absolute", top: -slopY, bottom: -slopY, left: -slopX, right: -slopX }}
    >
      <Button
        onPress={() => {
          if (haptic) Haptics.selectionAsync().catch(() => {});
          onPress();
        }}
        modifiers={[
          buttonStyle(glass ? "plain" : look === "prominent" ? "borderedProminent" : look),
          buttonBorderShape(round ? "circle" : "capsule"),
          controlSize(round ? "mini" : "small"), // the least room taken from the words: the box gives the size
          tintWith(look === "prominent" ? fill ?? INK.button : INK.text),
          disabledIf(disabled),
          ...(label ? [accessibilityLabel(label)] : []),
          ...(selected ? [accessibilityAddTraits(["isSelected"])] : []),
        ]}
      >
        <HStack spacing={GAP} modifiers={content}>
          {busy ? <ProgressView modifiers={[tintWith(color)]} /> : symbol ? <Image systemName={symbol} modifiers={[font({ size: symbolSize, weight })]} /> : null}
          {title ? <Text modifiers={words}>{title}</Text> : null}
          {trailing ? <Image systemName={trailing} modifiers={[font({ size: symbolSize * 0.8, weight })]} /> : null}
        </HStack>
      </Button>
    </Host>
  );
});

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    justifyContent: "center",
  },
  // Holds the button's room; the words seen are SwiftUI's.
  sizer: {
    flexDirection: "row",
    alignItems: "center",
    gap: GAP,
    opacity: 0,
  },
  words: {
    flexShrink: 1,
    fontWeight: "600",
    textAlign: "center",
  },
});
