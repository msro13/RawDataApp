// The replay drawn by Unity in the windshield's own scene (Replay.cs), so an
// iPhone shows the same airport and valley in both (27 Dec 2026, the user).
// The app keeps the film's clock and camera (replay/director.ts, film.ts, the
// web view's) and sends a line of numbers each frame (filmCsv.ts); Unity
// films the clip. onFailed hands the replay to the web view: a build whose
// framework is from before the replay, or no Unity at all (the simulator).
import React, { useEffect, useImperativeHandle, useRef, useState } from "react";
import { StyleSheet, View, type GestureResponderEvent } from "react-native";

import { CLIP_WORDS } from "@/components/flightgame/replay/clip";
import { Director } from "@/components/flightgame/replay/director";
import { Film } from "@/components/flightgame/replay/film";
import { ReplayGestures } from "@/components/flightgame/replay/gestures";
import { handleOf, type Commands, type ReplayPictureProps } from "@/components/flightgame/replay/picture";
import { LIVERY_INFO } from "@/components/aircraft/choice";

import { weatherCsv } from "./conditions";
import { filmCsv, replayCsv } from "./filmCsv";
import { NativeUnityView, readUnity, toUnity, unity, type UnityMessage, type UnityMessageEvent } from "./native";
import { useUnityRunning } from "./running";

const CLIP_ASPECT = 9 / 16;
const START_MS = 5000; // Unity up by then, or not at all
const ANSWER_MS = 20_000; // a cold start's scenery included
const CLIP_MS = 8000; // the film written, after its last frame

export default function UnityReplay({ ref, livery, track, ghost, weather, result, onReady, onFailed, onProgress, onClip }: ReplayPictureProps) {
  const [gestures] = useState(() => new ReplayGestures());
  const controls = useRef<Commands | null>(null);
  const hear = useRef<(message: UnityMessage) => void>(null);
  const aspect = useRef(CLIP_ASPECT);
  const filming = useRef(false);
  const redraw = useRef<() => void>(null);
  useUnityRunning();
  useImperativeHandle(ref, () => handleOf(controls), []);

  useEffect(() => {
    let raf = 0;
    let ready = false;
    let late: ReturnType<typeof setTimeout> | undefined; // the clip's
    const film = new Film(track, LIVERY_INFO[livery].aircraft, weather);
    const director = new Director(track, gestures, (time, playing, touched) => void onProgress(time, playing, touched));
    const now = () => performance.now();
    redraw.current = () => director.redraw();

    const draw = (at: number) => {
      const m = director.step(at);
      if (!m) return;
      toUnity("OnFilm", filmCsv(film, m.t, m.look, director.filming ? CLIP_ASPECT : aspect.current, m.mode, m.ghost ? ghost : null).csv);
    };
    const start = () => {
      toUnity("OnWeather", weatherCsv(weather, "replay"));
      toUnity("OnReplay", replayCsv(livery, weather));
      director.redraw();
    };
    const clipDone = (path?: string) => {
      if (!filming.current) return;
      clearTimeout(late);
      filming.current = false;
      if (director.filming) director.endClip(now());
      void onClip(path ? { uri: "file://" + path, mime: "video/mp4" } : null);
    };
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const at = now();
      draw(at);
      if (director.clipOver) {
        toUnity("OnClip", "");
        director.endClip(at);
        late = setTimeout(clipDone, CLIP_MS);
      }
    };

    controls.current = {
      play: (restart) => director.play(now(), restart),
      pause: () => director.pause(now()),
      seek: (t) => director.seek(now(), t),
      compare: (show) => director.compare(now(), show),
      centre: () => director.centre(),
      runway: (on) => director.runway(on),
      record(technical) {
        if (!ready || filming.current) return;
        filming.current = true;
        const at = now();
        director.startClip(at);
        draw(at); // its first picture, before the camera rolls
        toUnity("OnClip", JSON.stringify({ ...CLIP_WORDS, result, technical }));
      },
    };

    hear.current = (message) => {
      if (message.event === "ready") {
        // It has only now started: what came before was dropped.
        if (message.replay) start();
        else void onFailed();
      } else if (message.event === "replay") {
        if (message.error) void onFailed();
        else if (!ready) {
          ready = true;
          clearTimeout(silent);
          raf = requestAnimationFrame(frame);
          void onReady(true);
        }
      } else if (message.event === "clip") clipDone(message.path);
    };
    const absent = setTimeout(() => { if (!unity?.isInitialized()) void onFailed(); }, START_MS);
    const silent = setTimeout(() => void onFailed(), ANSWER_MS);
    start();
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(absent);
      clearTimeout(silent);
      clearTimeout(late);
      controls.current = null;
      hear.current = null;
      redraw.current = null;
      filming.current = false;
      toUnity("OnReplay", ""); // the clip with it
    };
  }, [livery, track, ghost, weather, result, onReady, onFailed, onProgress, onClip, gestures]);

  const touches = (e: GestureResponderEvent, each: (contact: { pointerId: number; clientX: number; clientY: number }, time: number) => void) => {
    for (const t of e.nativeEvent.changedTouches) each({ pointerId: Number(t.identifier), clientX: t.pageX, clientY: t.pageY }, t.timestamp);
  };
  if (!NativeUnityView) return null;
  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={({ nativeEvent: { layout } }) => {
        aspect.current = layout.width / Math.max(1, layout.height);
        redraw.current?.();
      }}
      onTouchStart={(e) => { if (!filming.current) touches(e, (c) => gestures.down(c)); }}
      onTouchMove={(e) => touches(e, (c) => gestures.move(c))}
      onTouchEnd={(e) => touches(e, (c, time) => gestures.up(c.pointerId, time))}
      onTouchCancel={(e) => touches(e, (c) => gestures.up(c.pointerId))}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <NativeUnityView
          style={StyleSheet.absoluteFill} autoUnloadOnUnmount={false}
          onUnityMessage={(e: UnityMessageEvent) => {
            const message = readUnity(e);
            if (message) hear.current?.(message);
          }}
        />
      </View>
    </View>
  );
}
