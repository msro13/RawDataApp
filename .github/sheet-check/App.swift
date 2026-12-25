import UIKit

@main final class AppDelegate: UIResponder, UIApplicationDelegate {
  func application(_ a: UIApplication, configurationForConnecting s: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
    let c = UISceneConfiguration(name: nil, sessionRole: s.role)
    c.delegateClass = SceneDelegate.self
    return c
  }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?
  func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
    let w = UIWindow(windowScene: scene as! UIWindowScene)
    w.overrideUserInterfaceStyle = .dark
    let vc = UIViewController()
    vc.view.backgroundColor = .black
    w.rootViewController = vc
    w.makeKeyAndVisible()
    window = w
    let env = ProcessInfo.processInfo.environment
    print("icon", ShareCard.appIcon?.size as Any, ShareCard.appIcon?.scale as Any)
    DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
      let title = env["CARD_TITLE"]!, subtitle = env["CARD_SUBTITLE"]!
      ShareCard.present(ShareCard(message: title + "\nA320, 1.19 g at touchdown. 340 ft · Calm and clear.\nYour controls: https://runway35.com/", title: title, subtitle: subtitle), from: vc) { print("done", $0, $1 as Any) }
    }
  }
}
