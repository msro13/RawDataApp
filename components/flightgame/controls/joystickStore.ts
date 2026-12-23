// The pilot's joystick setup (joystick.ts), kept on the device.
import { createStore } from "@/components/storage/store";

import { NO_SETUP, parseJoySetup, type JoySetup } from "./joystick";

export const joystickStore = createStore<JoySetup>("joystick.json", parseJoySetup, NO_SETUP, (s) => JSON.stringify({ v: 1, ...s }));
