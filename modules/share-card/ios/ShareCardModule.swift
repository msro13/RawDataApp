import ExpoModulesCore

// Called through components/community/shareSheet.ios.ts.
public final class ShareCardModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ShareCard")

    AsyncFunction("share") { (message: String, title: String, subtitle: String, promise: Promise) in
      guard let presenter = self.appContext?.utilities?.currentViewController() else {
        throw NoViewControllerException()
      }
      ShareCard.present(ShareCard(message: message, title: title, subtitle: subtitle), from: presenter) { sent, error in
        if let error { promise.reject(error) } else { promise.resolve(sent) }
      }
    }
    .runOnQueue(.main)
  }
}

final class NoViewControllerException: Exception, @unchecked Sendable {
  override var reason: String { "Nothing on the screen to share from" }
}
