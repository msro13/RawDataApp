import Foundation
import GameController
import UIKit

// The paired controllers, read by the game once a frame on the JavaScript
// thread. The list is kept up on the main thread, where iOS tells of a
// controller coming or going.
final class GamepadReader: @unchecked Sendable {
  private let lock = NSLock()
  private var controllers: [GCController] = []
  private var observers: [NSObjectProtocol] = []
  private var listeners = 0
  // Holds a UIInteraction (GCEventInteraction, iOS 18).
  private var interaction: (any UIInteraction)?

  // While something reads the controllers. From iOS 18 the window also says
  // that it takes their buttons itself, so that none works the app's own.
  @MainActor
  func start(in window: UIWindow?) {
    listeners += 1
    if listeners == 1 {
      for name in [Notification.Name.GCControllerDidConnect, .GCControllerDidDisconnect] {
        observers.append(NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in self?.refresh() })
      }
      refresh()
    }
    if #available(iOS 18.0, *), interaction == nil, let window {
      let taking = GCEventInteraction()
      taking.handledEventTypes = .gamepad
      window.addInteraction(taking)
      interaction = taking
    }
  }

  @MainActor
  func stop() {
    listeners = max(0, listeners - 1)
    guard listeners == 0 else { return }
    observers.forEach(NotificationCenter.default.removeObserver)
    observers = []
    lock.withLock { controllers = [] }
    if let interaction { interaction.view?.removeInteraction(interaction) }
    interaction = nil
  }

  private func refresh() {
    let now = GCController.controllers()
    lock.withLock { controllers = now }
  }

  func read() -> [[String: Any]] {
    lock.withLock { controllers }.compactMap { controller in
      guard let pad = controller.extendedGamepad else { return nil }
      return [
        "name": controller.vendorName ?? "",
        "category": controller.productCategory,
        "axes": Self.axes(pad),
        "buttons": Self.buttons(pad),
      ]
    }
  }

  // As a browser's standard gamepad has them (w3.org/TR/gamepad), so that one
  // layout serves both: down is +, and the buttons in this order.
  static func axes(_ pad: GCExtendedGamepad) -> [Double] {
    [pad.leftThumbstick, pad.rightThumbstick].flatMap { [Double($0.xAxis.value), Double(-$0.yAxis.value)] }
  }

  static func buttons(_ pad: GCExtendedGamepad) -> [Bool] {
    let touchpad = (pad as? GCDualShockGamepad)?.touchpadButton ?? (pad as? GCDualSenseGamepad)?.touchpadButton
    let inputs: [GCControllerButtonInput?] = [
      pad.buttonA, pad.buttonB, pad.buttonX, pad.buttonY,
      pad.leftShoulder, pad.rightShoulder, pad.leftTrigger, pad.rightTrigger,
      pad.buttonOptions, pad.buttonMenu, pad.leftThumbstickButton, pad.rightThumbstickButton,
      pad.dpad.up, pad.dpad.down, pad.dpad.left, pad.dpad.right,
      pad.buttonHome, touchpad,
    ]
    // A trigger counts from half its travel, so a finger resting on it does nothing.
    return inputs.map { ($0?.value ?? 0) > 0.5 }
  }
}
