package expo.modules.gamepad

import android.app.Activity
import android.content.Context
import android.hardware.input.InputManager
import android.os.Handler
import android.os.Looper
import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.Window
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Game controllers (a PS4 DualShock 4 over USB or Bluetooth, or any standard
// Android gamepad) for the flight game. While active, the activity's window
// hands controller key and motion events to GamepadState before the views
// see them; JS reads the state once a frame with read().
class GamepadModule : Module() {
  private val state = GamepadState()
  private val main = Handler(Looper.getMainLooper())
  @Volatile private var active = false
  @Volatile private var controllerName: String? = null
  private var hooked: Activity? = null

  private val inputManager: InputManager?
    get() = appContext.reactContext?.getSystemService(Context.INPUT_SERVICE) as? InputManager

  private val devices = object : InputManager.InputDeviceListener {
    override fun onInputDeviceAdded(deviceId: Int) = scan()
    override fun onInputDeviceRemoved(deviceId: Int) = scan()
    override fun onInputDeviceChanged(deviceId: Int) = scan()
  }

  private fun scan() {
    val name = InputDevice.getDeviceIds()
      .map { InputDevice.getDevice(it) }
      .firstOrNull { GamepadState.isController(it) }
      ?.name
    if (name == null) state.clear()
    controllerName = name
  }

  // Wraps the window's callback (once per activity: the activity can be
  // recreated) so controller events come here first.
  private fun hook() {
    val activity = appContext.currentActivity ?: return
    val window = activity.window ?: return
    val current = window.callback ?: return
    if (current !is Callback) window.callback = Callback(current)
    hooked = activity
  }

  private fun unhook() {
    val window = hooked?.window
    val current = window?.callback
    if (current is Callback) window.callback = current.base
    hooked = null
  }

  private inner class Callback(val base: Window.Callback) : Window.Callback by base {
    override fun dispatchKeyEvent(event: KeyEvent): Boolean =
      (active && state.onKey(event)) || base.dispatchKeyEvent(event)

    override fun dispatchGenericMotionEvent(event: MotionEvent): Boolean =
      (active && state.onMotion(event)) || base.dispatchGenericMotionEvent(event)
  }

  private fun setActive(on: Boolean) {
    main.post {
      if (on == active) return@post
      active = on
      if (on) {
        inputManager?.registerInputDeviceListener(devices, main)
        scan()
        hook()
      } else {
        inputManager?.unregisterInputDeviceListener(devices)
        unhook()
        state.clear()
      }
    }
  }

  override fun definition() = ModuleDefinition {
    Name("Gamepad")

    // The flight game turns it on while it is on screen.
    Function("setActive") { on: Boolean -> setActive(on) }

    Function("read") { state.read(controllerName != null) }

    Function("name") { controllerName }

    OnActivityEntersForeground {
      if (active) main.post { hook() }
    }

    OnDestroy {
      setActive(false)
    }
  }
}
