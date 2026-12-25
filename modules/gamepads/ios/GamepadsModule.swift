import ExpoModulesCore

// Called through components/flightgame/controls/gamepads.ts.
public final class GamepadsModule: Module {
  private let reader = GamepadReader()

  public func definition() -> ModuleDefinition {
    Name("Gamepads")

    AsyncFunction("start") {
      self.reader.start(in: self.appContext?.utilities?.currentViewController()?.view.window)
    }
    .runOnQueue(.main)

    AsyncFunction("stop") {
      self.reader.stop()
    }
    .runOnQueue(.main)

    Function("read") { self.reader.read() }
  }
}
