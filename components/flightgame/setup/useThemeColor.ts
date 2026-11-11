// On the web, the colour the browser paints around the page (Safari's bars
// on an iPhone, the theme-color meta in app/+html.tsx) follows the screen
// in front: paper for the setup screens and the menu, black (the page's
// own) once they are left for the game. Nothing to do on a phone's app.
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { Platform } from "react-native";

const PAGE_COLOR = "#000000"; // as in app/+html.tsx

export function useThemeColor(color: string) {
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "web" || typeof document === "undefined") return;
      const meta = document.querySelector('meta[name="theme-color"]');
      meta?.setAttribute("content", color);
      return () => meta?.setAttribute("content", PAGE_COLOR);
    }, [color])
  );
}
