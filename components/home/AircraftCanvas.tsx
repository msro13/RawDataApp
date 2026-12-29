"use dom";

import type { DOMProps } from "expo/dom";
import React, { useEffect, useRef } from "react";
import { DirectionalLight, Group, HemisphereLight, Mesh, OrthographicCamera, Scene, WebGPURenderer } from "three/webgpu";
import type { GameLivery } from "../aircraft/choice";
import { EXTERIORS } from "../flightgame/outside/three/liveries";

async function model(livery: GameLivery) {
  const { object, body } = await EXTERIORS[livery]();
  body.computeBoundingBox();
  const { min, max } = body.boundingBox!;
  object.position.z = -(min.z + max.z) / 2;
  const group = new Group();
  group.add(object);
  group.scale.setScalar(1 / (max.z - min.z));
  return group;
}

function dispose(group: Group) {
  group.traverse(mesh => {
    if (mesh instanceof Mesh) {
      mesh.geometry.dispose();
      mesh.material.map?.dispose();
      mesh.material.dispose();
    }
  });
}

export default function AircraftCanvas({ livery, light, onFrame }: {
  livery: GameLivery;
  light: boolean; // on the light page: a softer shadow
  onFrame: (livery: GameLivery | null) => Promise<void>;
  dom?: DOMProps;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const select = useRef<(livery: GameLivery) => void>(() => {});
  const ready = useRef(onFrame);
  useEffect(() => { ready.current = onFrame; }, [onFrame]);

  useEffect(() => {
    const c = canvas.current!;
    const scene = new Scene();
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.set(0, 0.95, 4);
    camera.lookAt(0, 0.082, 0);
    const key = new DirectionalLight(16773598, 2.15);
    const rim = new DirectionalLight(12180479, 2.8);
    key.position.set(-3, 5, 3);
    rim.position.set(2, 3, -4);
    scene.add(key, rim, new HemisphereLight(14937599, 8557492, 1.48));
    const cache = new Map<GameLivery, Promise<Group>>();
    let active: Group | undefined;
    let selected: GameLivery;
    let frame = 0, last = 0, gone = false;
    const fail = () => {
      cancelAnimationFrame(frame);
      if (!gone) void ready.current(null);
    };
    const renderer = new WebGPURenderer({ canvas: c, alpha: true, antialias: true, powerPreference: "low-power" });
    const resize = () => {
      const w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, 1500 / w));
      renderer.setSize(w, h, false);
      camera.top = Math.max(0.3, 0.59 * h / w);
      camera.bottom = -camera.top;
      camera.right = camera.top * w / h;
      camera.left = -camera.right;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    const init = renderer.init().then(() => {
      if (gone) return renderer.dispose();
      renderer.onDeviceLost = fail;
      renderer.setClearColor(0, 0);
      resize();
      observer.observe(c);
    });
    function animate(now: number) {
      if (!active || gone) return;
      frame = requestAnimationFrame(animate);
      if (last && now - last < 32) return;
      if (last) active.rotation.y -= Math.min(now - last, 64) * Math.PI / 30000;
      last = now;
      try { renderer.render(scene, camera); } catch { fail(); }
    }
    select.current = type => {
      selected = type;
      if (!cache.has(type)) cache.set(type, model(type));
      Promise.all([init, cache.get(type)!]).then(([, group]) => {
        if (gone || selected !== type) return;
        if (active) scene.remove(active);
        active = group;
        group.rotation.y = Math.PI * 0.69;
        scene.add(group);
        cancelAnimationFrame(frame);
        last = 0;
        animate(performance.now());
        void ready.current(type);
        // Keep this one and the one before it: the textures are large.
        cache.delete(type);
        cache.set(type, Promise.resolve(group));
        for (const [other, item] of [...cache].slice(0, -2)) {
          cache.delete(other);
          void item.then(dispose, () => {});
        }
      }).catch(() => { if (selected === type) fail(); });
    };
    return () => {
      gone = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      for (const item of cache.values()) void item.then(dispose, () => {});
      if (renderer.hasInitialized()) renderer.dispose();
    };
  }, []);
  useEffect(() => { select.current(livery); }, [livery]);
  return <canvas ref={canvas} aria-hidden style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", filter: `drop-shadow(2px 14px 6px rgba(0,0,0,${light ? 0.22 : 0.4}))` }} />;
}
