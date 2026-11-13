// The app's appearance: always dark (decided 13 Nov 2026, the user: dark
// mode on every screen, whatever the phone's setting). On a phone the root
// layout also tells React Native (Appearance.setColorScheme), so native
// headers, alerts, menus and the keyboard are dark too; the web has no such
// switch, so the screens read this instead of the system's scheme.
export type Scheme = "light" | "dark";
export const APP_SCHEME: Scheme = "dark";
export const useColorScheme = (): Scheme => APP_SCHEME;
