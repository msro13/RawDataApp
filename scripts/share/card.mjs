// The picture under a link to runway35.com in WhatsApp and the like (21 Dec
// 2026, the user: the invite loop): Home's night approach, cut to the
// 1200 × 630 those apps show, with the game's words. The landing and the
// sender are in the card's text (server/web), as the picture is one for all.
//
//   NODE_PATH=$(npm root -g) node scripts/share/card.mjs
//
// writes public/share-card.jpg, small: WhatsApp drops a large one.
import { readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const at = (p) => fileURLToPath(new URL("../../" + p, import.meta.url));
const photo = "data:image/jpeg;base64," + readFileSync(at("assets/images/home-night.jpg")).toString("base64");
const out = at("public/share-card.jpg");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>
  body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: #000; color: #fff; font-family: Inter, "Liberation Sans", Arial, sans-serif; }
  img { position: absolute; left: 0; top: -425px; width: 1200px; }
  .shade { position: absolute; inset: 0; background: linear-gradient(90deg, #000000e6 0%, #000000a6 38%, #00000000 62%); }
  .words { position: absolute; left: 64px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; }
  .brand { color: #ffbb94; font-size: 30px; font-weight: 700; letter-spacing: 3px; }
  .title { font-size: 92px; line-height: 96px; font-weight: 800; letter-spacing: -2px; margin: 18px 0 22px; }
  .line { font-size: 32px; color: #ffffffcc; }
</style><img src="${photo}"><div class="shade"></div>
<div class="words"><div class="brand">RUNWAY 35</div><div class="title">Your<br>controls.</div><div class="line">Beat this A320 landing</div></div>`);
await page.waitForFunction(() => document.images[0].complete);
await page.screenshot({ path: out, type: "jpeg", quality: 82 });
await browser.close();
console.log(out, Math.round(statSync(out).size / 1024) + " KB");
