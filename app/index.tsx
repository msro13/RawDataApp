import { Redirect } from "expo-router";

// The app opens straight on the flight game's approach setup. The modules
// menu (Task Sharing, …) is one tap away from its header, at /menu.
export default function Index() {
  return <Redirect href="/flightgame" />;
}
