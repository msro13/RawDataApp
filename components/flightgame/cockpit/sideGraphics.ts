import { CanvasTexture, SRGBColorSpace } from "three";

// One sheet for the sidewall legends and contact shadows.
// The blank lower-left patch is sampled by the vertex-coloured hardware.
export function sideGraphics() {
  const page = document.createElement("canvas");
  page.width = page.height = 1024;
  const c = page.getContext("2d")!;
  c.fillStyle = "#fff";
  c.fillRect(0, 0, 1024, 1024);
  function text(str: string, x: number, y: number, px: number, ink = "#edf6fb", align: CanvasTextAlign = "center") {
    c.font = "600 " + px + "px Arial, sans-serif";
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillStyle = ink;
    c.fillText(str, x, y);
  }
  function fill(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  // Paint perforations together to avoid hundreds of tiny cylinders.
  fill(112, 112, 544, 288, "#7890a3");
  c.fillStyle = "#293d50";
  for (let j = -4; j <= 4; j++) {
    for (let i = -8; i <= 8; i++) {
      if ((i / 8.3) ** 2 + (j / 4.7) ** 2 > 1) continue;
      c.beginPath();
      c.arc(384 + i * 29, 256 + j * 26, 6, 0, Math.PI * 2);
      c.fill();
    }
  }
  const legends = [
    ["OXYGEN MASK", "#b74351"],
    ["EMERGENCY", "#af4351"],
    ["STOW", "#32465a"],
    ["115 V AC     60 Hz", "#384f62"],
    ["USB", "#344b5c"],
    ["LOUD SPKR", "#536e84"],
    ["CONSOLE LT", "#536e84"],
    ["OIS BRT", "#536e84"],
    ["MAP LT", "#536e84"],
    ["RUDDER DISC", "#17212d"],
    ["PULL", "#27364a"],
    ["MIC", "#233445"],
    ["MASK   /   TEST", "#2c4154"],
    ["WINDOW", "#324b60"],
    ["OPEN   →", "#263745"],
    ["PEDALS", "#344655"],
  ];
  legends.forEach(([t, ink], i) => {
    const x = 120 + (i % 2) * 360,
      y = 656 + Math.floor(i / 2) * 44;
    fill(x, y, 352, 40, ink);
    text(t, x + 176, y + 21, 28);
  });
  // Console paint with local contact shadows around the bellows and tiller.
  fill(770, 0, 254, 640, "#7890a3");
  c.save();
  c.beginPath();
  c.rect(780, 10, 233, 608);
  c.clip();
  c.shadowColor = "#112439aa";
  c.shadowBlur = 14;
  c.shadowOffsetX = 6;
  c.shadowOffsetY = 6;
  c.fillStyle = "#223344";
  c.beginPath();
  c.roundRect(802, 307, 104, 121, 15);
  c.fill();
  c.beginPath();
  c.arc(925, 556, 45, 0, Math.PI * 2);
  c.fill();
  c.shadowColor = "transparent";
  const wash = c.createLinearGradient(0, 42, 0, 152);
  wash.addColorStop(0, "#17273599");
  wash.addColorStop(1, "#17273500");
  c.fillStyle = wash;
  c.fillRect(780, 10, 233, 150);
  c.restore();
  const result = new CanvasTexture(page);
  result.colorSpace = SRGBColorSpace;
  result.anisotropy = 4;
  return result;
}
