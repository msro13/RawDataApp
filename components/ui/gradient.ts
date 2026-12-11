// A CSS gradient as a view's background image: React Native's style
// properties on a phone, the browser's on the web. Drawn once: repeated, as
// CSS has it by default, its other edge shows in the view's border.
import { Platform, type ViewStyle } from "react-native";

export const gradient = (g: string) =>
  (Platform.OS === "web"
    ? { backgroundImage: g, backgroundRepeat: "no-repeat" }
    : { experimental_backgroundImage: g, experimental_backgroundRepeat: "no-repeat" }) as ViewStyle;
