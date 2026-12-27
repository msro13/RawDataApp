// The deck alone, its windows clear, over Unity's view of what is outside
// (outside/unity/UnityCockpit.tsx): Windshield3D's renderCockpit without its
// scenery, on the same renderer.
import { type PerspectiveCamera, type Scene, WebGPURenderer } from "three/webgpu";

import type { OutsidePose, OutsideWeather } from "../outside/scene";
import { webgpuUsable } from "../outside/three/Windshield3D";

export class DeckView {
  static async create(canvas: HTMLCanvasElement, { onLost }: { onLost: () => void }): Promise<DeckView> {
    const renderer = new WebGPURenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      forceWebGL: !(await webgpuUsable()),
      reversedDepthBuffer: true,
    });
    renderer.shadowMap.enabled = true; // the A320 deck's sun (a320Light.ts)
    renderer.setClearColor(0x000000, 0);
    renderer.onDeviceLost = onLost;
    await renderer.init();
    return new DeckView(renderer);
  }

  private constructor(private renderer: WebGPURenderer) {}

  setSize(w: number, h: number, dpr: number) {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
  }

  // Unity's: the deck keeps the light it was made in (cabinLight.ts).
  setWeather(_weather: OutsideWeather) {}

  renderCockpit(_pose: OutsidePose, cabin: Scene, head: PerspectiveCamera) {
    this.renderer.render(cabin, head);
  }

  dispose() {
    this.renderer.dispose();
  }
}
