package expo.modules.gamepad

import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent

// The latest state of the game controllers, filled from the activity's key
// and motion events on the main thread and read by JS once a frame. A
// DualShock 4 is a standard HID gamepad to Android over USB and over
// Bluetooth alike, so both arrive here the same way.
//
// Buttons are numbered as in the W3C standard gamepad (the web build reads
// the same layout from the Gamepad API): 0 cross, 1 circle, 2 square,
// 3 triangle, 4 L1, 5 R1, 6 L2, 7 R2, 8 share, 9 options, 10 L3, 11 R3,
// 12–15 D-pad up, down, left, right, 16 PS.
class GamepadState {
  private val lock = Any()
  private val axes = DoubleArray(AXES)
  private var held = 0
  // Buttons pressed since the last read, so a press shorter than a frame is
  // not lost.
  private var pressed = 0
  private var analogTriggers = false

  fun isGamepad(source: Int): Boolean =
    source and InputDevice.SOURCE_GAMEPAD == InputDevice.SOURCE_GAMEPAD ||
      source and InputDevice.SOURCE_JOYSTICK == InputDevice.SOURCE_JOYSTICK

  // Returns true when the key was a controller button (it is consumed then:
  // unhandled, circle would act as BACK and the D-pad would move focus).
  fun onKey(event: KeyEvent): Boolean {
    if (!isGamepad(event.source) && !KeyEvent.isGamepadButton(event.keyCode)) return false
    val bit = BUTTONS[event.keyCode] ?: return KeyEvent.isGamepadButton(event.keyCode)
    synchronized(lock) {
      when (event.action) {
        KeyEvent.ACTION_DOWN -> {
          if (event.repeatCount == 0) pressed = pressed or (1 shl bit)
          held = held or (1 shl bit)
        }
        KeyEvent.ACTION_UP -> held = held and (1 shl bit).inv()
      }
    }
    return true
  }

  fun onMotion(event: MotionEvent): Boolean {
    if (event.source and InputDevice.SOURCE_JOYSTICK != InputDevice.SOURCE_JOYSTICK ||
      event.action != MotionEvent.ACTION_MOVE
    ) {
      return false
    }
    val device = event.device
    fun has(axis: Int) = device?.getMotionRange(axis, event.source) != null
    synchronized(lock) {
      axes[0] = event.getAxisValue(MotionEvent.AXIS_X).toDouble()
      axes[1] = event.getAxisValue(MotionEvent.AXIS_Y).toDouble()
      axes[2] = event.getAxisValue(MotionEvent.AXIS_Z).toDouble()
      axes[3] = event.getAxisValue(MotionEvent.AXIS_RZ).toDouble()
      // L2 and R2: LTRIGGER and RTRIGGER (some drivers send BRAKE and GAS
      // instead, or as well).
      analogTriggers = has(MotionEvent.AXIS_LTRIGGER) || has(MotionEvent.AXIS_BRAKE)
      axes[4] = maxOf(event.getAxisValue(MotionEvent.AXIS_LTRIGGER), event.getAxisValue(MotionEvent.AXIS_BRAKE)).toDouble()
      axes[5] = maxOf(event.getAxisValue(MotionEvent.AXIS_RTRIGGER), event.getAxisValue(MotionEvent.AXIS_GAS)).toDouble()
      // The D-pad comes as a hat; it is read as the four buttons.
      val hatX = event.getAxisValue(MotionEvent.AXIS_HAT_X)
      val hatY = event.getAxisValue(MotionEvent.AXIS_HAT_Y)
      hat(12, hatY < -0.5f)
      hat(13, hatY > 0.5f)
      hat(14, hatX < -0.5f)
      hat(15, hatX > 0.5f)
    }
    return true
  }

  private fun hat(bit: Int, down: Boolean) {
    val mask = 1 shl bit
    if (down && held and mask == 0) pressed = pressed or mask
    held = if (down) held or mask else held and mask.inv()
  }

  // [connected, lx, ly, rx, ry, l2, r2, held, pressed]: the sticks −1…1
  // (y down positive), the triggers 0…1, the buttons as bit masks.
  fun read(connected: Boolean): List<Double> = synchronized(lock) {
    val l2 = if (analogTriggers) axes[4] else if (held and (1 shl 6) != 0) 1.0 else 0.0
    val r2 = if (analogTriggers) axes[5] else if (held and (1 shl 7) != 0) 1.0 else 0.0
    val out = listOf(
      if (connected) 1.0 else 0.0,
      axes[0], axes[1], axes[2], axes[3], l2, r2,
      held.toDouble(), pressed.toDouble()
    )
    pressed = 0
    out
  }

  fun clear() = synchronized(lock) {
    axes.fill(0.0)
    held = 0
    pressed = 0
  }

  companion object {
    private const val AXES = 6
    private val BUTTONS = mapOf(
      KeyEvent.KEYCODE_BUTTON_A to 0,
      KeyEvent.KEYCODE_BUTTON_B to 1,
      KeyEvent.KEYCODE_BUTTON_X to 2,
      KeyEvent.KEYCODE_BUTTON_Y to 3,
      KeyEvent.KEYCODE_BUTTON_L1 to 4,
      KeyEvent.KEYCODE_BUTTON_R1 to 5,
      KeyEvent.KEYCODE_BUTTON_L2 to 6,
      KeyEvent.KEYCODE_BUTTON_R2 to 7,
      KeyEvent.KEYCODE_BUTTON_SELECT to 8,
      KeyEvent.KEYCODE_BUTTON_START to 9,
      KeyEvent.KEYCODE_BUTTON_THUMBL to 10,
      KeyEvent.KEYCODE_BUTTON_THUMBR to 11,
      KeyEvent.KEYCODE_DPAD_UP to 12,
      KeyEvent.KEYCODE_DPAD_DOWN to 13,
      KeyEvent.KEYCODE_DPAD_LEFT to 14,
      KeyEvent.KEYCODE_DPAD_RIGHT to 15,
      KeyEvent.KEYCODE_BUTTON_MODE to 16,
    )

    // Whether a device is a game controller (not a keyboard with a D-pad).
    fun isController(device: InputDevice?): Boolean {
      if (device == null || device.isVirtual) return false
      val s = device.sources
      return s and InputDevice.SOURCE_GAMEPAD == InputDevice.SOURCE_GAMEPAD ||
        s and InputDevice.SOURCE_JOYSTICK == InputDevice.SOURCE_JOYSTICK
    }
  }
}
