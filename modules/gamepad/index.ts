// Game controllers for the flight game: a PS4 DualShock 4 (USB or
// Bluetooth) or any standard gamepad. Android reads them natively
// (android/), the web build through the browser's Gamepad API; elsewhere,
// and in an app built before this module, there is never a controller.
export { gamepadName, readGamepad, setGamepadActive } from "./src/Gamepad";
export { BUTTON, isDown, wasPressed, type GamepadSnapshot } from "./src/types";
