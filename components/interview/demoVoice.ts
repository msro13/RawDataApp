// The scripted interview's voice (demo.ts), for the preview, whatever the
// message: one of the cockpit's. Apart from the script, whose tests run
// without assets.
import { Asset } from "expo-asset";

export async function demoVoice(): Promise<ArrayBuffer> {
  await new Promise((r) => setTimeout(r, 600));
  const asset = Asset.fromModule(require("@/assets/sound/v_go_around_windshear_ahead.wav"));
  return (await fetch(asset.uri)).arrayBuffer();
}
