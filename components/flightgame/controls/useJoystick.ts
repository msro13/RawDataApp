// The joystick in the game (joystick.ts): read once a frame while the game
// is up, what it asks for given to the game, and to the on-screen stick,
// lever and rudder so they move with it.
import { useEffect, useRef, useState } from "react";
import { useSharedValue, type SharedValue } from "react-native-reanimated";

import { gamepadsHere, readPads } from "./gamepads";
import { JOY_INIT, joystickStep, padName, readFrame, resolveSetup, type Detents, type JoyNow, type JoyOrders } from "./joystick";
import { joystickStore } from "./joystickStore";
import type { SidestickValue } from "./Sidestick";

export type Joystick = {
  name: string | null; // the first device's, while one is connected
  stick: SharedValue<SidestickValue>;
  rudder: SharedValue<number>;
  thrust: SharedValue<{ t: number }>; // a new object each time it moves the lever
};

export function useJoystick({ active, detents, now, onOrders }: {
  active: boolean;
  detents: Detents;
  now: () => JoyNow;
  onOrders: (o: JoyOrders) => void;
}): Joystick {
  const [name, setName] = useState<string | null>(null);
  const stick = useSharedValue<SidestickValue>({ x: 0, y: 0 });
  const rudder = useSharedValue(0);
  const thrust = useSharedValue({ t: 0 });
  const opts = useRef({ active, detents, now, onOrders });
  useEffect(() => {
    opts.current = { active, detents, now, onOrders };
  });

  useEffect(() => {
    if (!gamepadsHere) return;
    let memory = JOY_INIT;
    let last = 0;
    let frame = 0;
    const read = (ms: number) => {
      frame = requestAnimationFrame(read);
      const dt = last > 0 ? Math.min(0.1, (ms - last) / 1000) : 0;
      last = ms;
      const pads = readPads();
      setName(pads.length > 0 ? padName(pads[0].id) : null);
      const o = opts.current;
      const r = joystickStep(memory, readFrame(resolveSetup(joystickStore.get(), pads), pads), o.now(), o.detents, dt, o.active);
      memory = r.memory;
      if (r.orders.stick) stick.set(r.orders.stick);
      if (r.orders.rudder !== undefined) rudder.set(r.orders.rudder);
      if (r.orders.thrust !== undefined) thrust.set({ t: r.orders.thrust });
      if (Object.keys(r.orders).length > 0) o.onOrders(r.orders);
    };
    frame = requestAnimationFrame(read);
    return () => cancelAnimationFrame(frame);
  }, [stick, rudder, thrust]);

  return { name, stick, rudder, thrust };
}
