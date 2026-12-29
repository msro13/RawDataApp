// One icon, by its Material name: Apple's own symbol on an iPhone and an
// iPad (29 Dec 2026, the user: "menus Apple would use for its software"),
// Material's on the web and Android. Every icon of the menus goes through
// here; a new one needs its symbol in SYMBOLS, which the types check against
// Apple's list.
import React from "react";
import { Platform, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { SymbolView, type SFSymbol } from "expo-symbols";

export const SYMBOLS = {
  "account-circle": "person.crop.circle.fill",
  air: "wind",
  "airline-seat-recline-normal": "figure.seated.seatbelt",
  "arrow-forward": "arrow.right",
  "auto-awesome": "sparkles",
  autorenew: "arrow.triangle.2.circlepath",
  badge: "person.text.rectangle.fill",
  "bar-chart": "chart.bar.fill",
  block: "nosign",
  cancel: "xmark.circle.fill",
  check: "checkmark",
  "check-circle": "checkmark.circle.fill",
  checklist: "checklist",
  "chevron-right": "chevron.right",
  cloud: "cloud.fill",
  "control-camera": "dpad",
  copyright: "c.circle",
  delete: "trash",
  description: "doc.text.fill",
  "do-not-disturb-on": "minus.circle",
  email: "envelope.fill",
  "emoji-events": "trophy.fill",
  event: "calendar",
  "event-available": "calendar.circle.fill",
  "expand-less": "chevron.up",
  "expand-more": "chevron.down",
  explore: "safari.fill",
  "fact-check": "checklist.checked",
  "fast-forward": "forward.fill",
  favorite: "heart.fill",
  flag: "flag.fill",
  flight: "airplane",
  "flight-land": "airplane.arrival",
  "flight-takeoff": "airplane.departure",
  gavel: "building.columns.fill",
  "graphic-eq": "waveform",
  groups: "person.3.fill",
  hearing: "ear",
  height: "arrow.up.and.down",
  help: "questionmark.circle.fill",
  info: "info.circle.fill",
  insights: "chart.line.uptrend.xyaxis",
  layers: "rectangle.stack.fill",
  link: "link",
  "local-fire-department": "flame.fill",
  lock: "lock.fill",
  logout: "rectangle.portrait.and.arrow.right",
  masks: "facemask.fill",
  memory: "cpu",
  "menu-book": "book.closed.fill",
  "military-tech": "medal.fill",
  "more-horiz": "ellipsis",
  movie: "film",
  navigation: "location.north.fill",
  "notifications-none": "bell.fill",
  people: "person.2.fill",
  person: "person.fill",
  "person-off": "person.crop.circle.badge.xmark",
  "phone-iphone": "iphone",
  "photo-camera": "camera.fill",
  "play-arrow": "play.fill",
  "play-circle": "play.circle.fill",
  "power-settings-new": "power",
  "privacy-tip": "hand.raised.fill",
  quiz: "questionmark.bubble.fill",
  radar: "dot.radiowaves.left.and.right",
  "rate-review": "star.bubble.fill",
  "record-voice-over": "person.wave.2.fill",
  refresh: "arrow.clockwise",
  replay: "arrow.counterclockwise",
  report: "exclamationmark.octagon.fill",
  schedule: "clock",
  school: "graduationcap.fill",
  "smart-toy": "sparkles.rectangle.stack.fill",
  speed: "speedometer",
  "sports-esports": "gamecontroller.fill",
  star: "star.fill",
  "star-border": "star",
  "stop-circle": "stop.circle.fill",
  storm: "hurricane",
  straighten: "ruler",
  style: "rectangle.fill.on.rectangle.angled.fill",
  "swap-horiz": "arrow.left.arrow.right",
  terrain: "mountain.2.fill",
  "thumb-up": "hand.thumbsup.fill",
  "touch-app": "hand.tap.fill",
  "track-changes": "target",
  "trending-down": "arrow.down.right",
  tune: "slider.horizontal.3",
  verified: "checkmark.seal.fill",
  "vertical-align-bottom": "arrow.down.to.line",
  "view-in-ar": "cube.fill",
  warning: "exclamationmark.triangle.fill",
  "warning-amber": "exclamationmark.triangle",
  "wifi-off": "wifi.slash",
  "workspace-premium": "rosette",
} as const satisfies Partial<Record<keyof typeof MaterialIcons.glyphMap, SFSymbol>>;
export type GlyphName = keyof typeof SYMBOLS;

// `size` is Material's box; a symbol fills its own box to the edges, so it
// is drawn a little smaller to look the same.
export default function Glyph({ name, size, color, weight = "semibold", style }: {
  name: GlyphName;
  size: number;
  color: string;
  weight?: "regular" | "medium" | "semibold" | "bold";
  style?: StyleProp<ViewStyle>;
}) {
  if (Platform.OS === "ios") {
    return <SymbolView name={SYMBOLS[name]} size={Math.round(size * 0.92)} tintColor={color} weight={weight} resizeMode="scaleAspectFit" style={[{ width: size, height: size }, style]} />;
  }
  return <MaterialIcons name={name} size={size} color={color} style={style as StyleProp<TextStyle>} />;
}
