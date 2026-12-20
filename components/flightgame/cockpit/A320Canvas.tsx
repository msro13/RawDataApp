"use dom";

import type { DOMProps } from "expo/dom";
import React, { useEffect, useRef } from "react";
import {
  BufferAttribute, DirectionalLight, DoubleSide, HemisphereLight, Mesh, MeshStandardMaterial, PCFShadowMap,
  PerspectiveCamera, PointLight, Scene, SRGBColorSpace, TextureLoader, WebGPURenderer,
} from "three/webgpu";
import { unpack } from "../outside/three/replayGeometry";
import type { OutsideWeather } from "../outside/scene";
import { skyFor } from "../outside/sky";
import { PANEL_TILT, type deckLayout } from "./deckLayout";
import data from "./a320.data.json";

type Frame = {
  width: number;
  height: number;
  eye: ReturnType<typeof deckLayout>["eye"];
  weather: OutsideWeather;
  gearDown: boolean;
};

// The pilot's eye and the gear lever are the only moving parts. Render
// on changes so the windshield can use the GPU between adjustments.
async function cabin(canvas: HTMLCanvasElement, failed: () => void, reduced: boolean) {
  const renderer = new WebGPURenderer({ canvas, alpha: true, antialias: !reduced, forceWebGL: !reduced });
  const scene = new Scene(), camera = new PerspectiveCamera();
  const sky = new HemisphereLight(14413311, 8951210);
  const sun = new DirectionalLight();
  const fill = new DirectionalLight(16772571);
  fill.position.set(-1, 1, 3);
  const screens = [-0.11, 0.11].map(x => {
    const light = new PointLight(6796799, 0, 0.095);
    light.position.set(x, 0.088, -0.035);
    return light;
  });
  const amber = new PointLight(16755550, 0, 0.12);
  amber.position.set(0, 0.148, 0.012);
  scene.add(sky, sun, fill, ...screens, amber);
  const materials = new Map<number, MeshStandardMaterial>();
  const meshes: Mesh[] = [];
  let lever: Mesh | undefined;
  function dispose() {
    for (const mesh of meshes) mesh.geometry.dispose();
    for (const material of materials.values()) {
      material.map?.dispose();
      material.dispose();
    }
    sun.shadow.dispose();
    renderer.dispose();
  }
  try {
    await renderer.init();
    renderer.onDeviceLost = failed;
    renderer.setClearColor(0, 0);
    renderer.shadowMap.enabled = sun.castShadow = !reduced;
    renderer.shadowMap.type = PCFShadowMap;
    sun.shadow.autoUpdate = false;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 3;
    sun.shadow.bias = -0.00006;
    sun.shadow.normalBias = 0.00032;
    Object.assign(sun.shadow.camera, { left: -0.38, right: 0.38, top: 0.4, bottom: -0.2, near: 0.1, far: 6 });
    sun.shadow.camera.updateProjectionMatrix();
    const loader = new TextureLoader();
    await Promise.all(Object.entries(data.maps).map(async ([id, url]) => {
      const map = await loader.loadAsync(url);
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = 4;
      materials.set(Number(id), new MeshStandardMaterial({ map, side: DoubleSide, roughness: 0.69, vertexColors: true }));
    }));
    for (const part of data.parts) {
      const geo = unpack(part, 50000);
      const ao = atob(part.ao);
      const color = new Uint8Array(3 * ao.length);
      for (let i = 0; i < ao.length; i++) color.fill(ao.charCodeAt(i), 3 * i, 3 * i + 3);
      geo.setAttribute("color", new BufferAttribute(color, 3, true));
      const mesh = new Mesh(geo, materials.get(part.texture));
      if (part.gearLever) {
        mesh.position.set(0, 0.054, -0.069);
        geo.translate(0, -0.054, 0.069);
        lever = mesh;
      }
      mesh.castShadow = mesh.receiveShadow = true;
      meshes.push(mesh);
      scene.add(mesh);
    }
  } catch (error) {
    dispose();
    throw error;
  }
  let w = 0, h = 0;
  function draw({ width, height, eye, weather, gearDown }: Frame) {
    if (w !== width || h !== height) {
      w = width;
      h = height;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, reduced ? 1 : 2.5, 2048 / Math.max(w, h)));
      renderer.setSize(w, h, false);
    }
    const light = skyFor(weather);
    const angle = gearDown ? 0.68 : 0;
    if (lever && lever.rotation.x !== angle) {
      lever.rotation.x = angle;
      sun.shadow.needsUpdate = true;
    }
    sky.intensity = light.night ? 0.34 : 0.78 + 0.76 * light.ambient;
    sun.color.set(light.sun);
    const side = light.az > 180 ? 2 : -2;
    if (sun.position.x !== side) {
      sun.position.set(side, 1.65, -2.6);
      sun.shadow.needsUpdate = true;
    }
    sun.intensity = 2.45 * light.direct;
    fill.intensity = light.night ? 0.48 : 1.08;
    const glow = light.night ? 1 : Math.max(0, 1 - light.ambient);
    for (const screen of screens) screen.intensity = 0.004 * glow;
    amber.intensity = 0.006 * glow;
    camera.position.set(eye.x, eye.y, eye.z);
    camera.rotation.x = -PANEL_TILT;
    camera.near = 0.002;
    camera.far = 2;
    camera.fov = 2 * Math.atan(h / (2 * eye.focal)) * 180 / Math.PI;
    camera.setViewOffset(w, h, 0, h / 2 - eye.centre, w, h);
    renderer.render(scene, camera);
  }
  return { draw, dispose };
}

export default function A320Canvas({ width, height, eye, weather, gearDown, onFailed }: Frame & {
  onFailed: () => Promise<void>;
  dom?: DOMProps;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ width, height, eye, weather, gearDown });
  const model = useRef<Awaited<ReturnType<typeof cabin>> | null>(null);
  useEffect(() => {
    latest.current = { width, height, eye, weather, gearDown };
    try { model.current?.draw(latest.current); } catch { void onFailed(); }
  }, [width, height, eye, weather, gearDown, onFailed]);
  useEffect(() => {
    let gone = false;
    const fail = () => { if (!gone) void onFailed(); };
    cabin(ref.current!, fail, false).catch(() => cabin(ref.current!, fail, true)).then(deck => {
      if (gone) return deck.dispose();
      model.current = deck;
      deck.draw(latest.current);
    }).catch(fail);
    return () => {
      gone = true;
      model.current?.dispose();
      model.current = null;
    };
  }, [onFailed]);
  return <canvas ref={ref} aria-hidden style={{ position: "absolute", inset: 0, width, height, pointerEvents: "none" }} />;
}
