import LinkPresentation
import UIKit

final class Variant: NSObject, UIActivityItemSource {
  let kind: String
  init(_ kind: String) { self.kind = kind }
  func activityViewControllerPlaceholderItem(_ c: UIActivityViewController) -> Any { "x" }
  func activityViewController(_ c: UIActivityViewController, itemForActivityType t: UIActivity.ActivityType?) -> Any? { "x" }
  func activityViewControllerLinkMetadata(_ c: UIActivityViewController) -> LPLinkMetadata? {
    let m = LPLinkMetadata()
    m.title = kind
    m.originalURL = URL(fileURLWithPath: "variant")
    let big = NSItemProvider(object: ShareCard.enlarged(ShareCard.appIcon!))
    if kind == "icon" { m.iconProvider = big } else { m.iconProvider = big; m.imageProvider = big }
    return m
  }
}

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
      setvbuf(stdout, nil, _IONBF, 0)
      print("icon", ShareCard.appIcon as Any, "| AppIcon", UIImage(named: "AppIcon") as Any)
      if env["CARD_SUBTITLE"] == "variant" {
        vc.present(UIActivityViewController(activityItems: [Variant(env["CARD_TITLE"]!)], applicationActivities: nil), animated: true)
        return
      }
      let title = env["CARD_TITLE"]!, subtitle = env["CARD_SUBTITLE"]!
      ShareCard.present(ShareCard(message: title + "\nA320, 1.19 g at touchdown. 340 ft · Calm and clear.\nYour controls: https://runway35.com/", title: title, subtitle: subtitle), from: vc) { print("done", $0, $1 as Any) }
    }
  }
}
