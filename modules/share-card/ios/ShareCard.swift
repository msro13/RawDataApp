import LinkPresentation
import UIKit

// The message the share sheet hands to the app chosen, and what stands at the
// sheet's own top while the pilot chooses: the app's icon and two lines. Left
// to itself iOS puts a text symbol and the message's first line there.
final class ShareCard: NSObject, UIActivityItemSource {
  private let message: String
  private let title: String
  private let subtitle: String

  init(message: String, title: String, subtitle: String) {
    self.message = message
    self.title = title
    self.subtitle = subtitle
  }

  func activityViewControllerPlaceholderItem(_ controller: UIActivityViewController) -> Any { message }

  func activityViewController(_ controller: UIActivityViewController, itemForActivityType type: UIActivity.ActivityType?) -> Any? { message }

  // Mail's subject.
  func activityViewController(_ controller: UIActivityViewController, subjectForActivityType type: UIActivity.ActivityType?) -> String { title }

  func activityViewControllerLinkMetadata(_ controller: UIActivityViewController) -> LPLinkMetadata? {
    let metadata = LPLinkMetadata()
    metadata.title = title
    // The second line is the address's: a file's is shown as it is written,
    // where a site's would be its domain alone. It must hold no "/".
    metadata.originalURL = URL(fileURLWithPath: subtitle)
    if let icon = Self.appIcon { metadata.imageProvider = NSItemProvider(object: Self.enlarged(icon)) }
    return metadata
  }

  // The icon the phone shows for the app, so a new icon needs nothing here.
  static var appIcon: UIImage? {
    let info = Bundle.main.infoDictionary
    let icons = (info?["CFBundleIcons"] ?? info?["CFBundleIcons~ipad"]) as? [String: Any]
    let files = (icons?["CFBundlePrimaryIcon"] as? [String: Any])?["CFBundleIconFiles"] as? [String]
    return files?.last.flatMap { UIImage(named: $0) }
  }

  // A picture as small as an icon's is drawn small, in the middle of a white
  // tile; a large one fills the tile.
  static func enlarged(_ image: UIImage) -> UIImage {
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    let size = CGSize(width: 512, height: 512)
    return UIGraphicsImageRenderer(size: size, format: format).image { _ in image.draw(in: CGRect(origin: .zero, size: size)) }
  }

  // `done`: whether it was sent, or the sheet closed without.
  static func present(_ card: ShareCard, from presenter: UIViewController, done: @escaping (Bool, Error?) -> Void) {
    let sheet = UIActivityViewController(activityItems: [card], applicationActivities: nil)
    // Called with an activity and not completed when the pilot backs out of
    // one app: the sheet may still be there, so that is not the end yet.
    sheet.completionWithItemsHandler = { type, completed, _, error in
      if error != nil || completed || type == nil { done(completed, error) }
    }
    // An iPad's sheet is a popover, which must come from somewhere.
    if let popover = sheet.popoverPresentationController {
      popover.sourceView = presenter.view
      popover.sourceRect = CGRect(x: presenter.view.bounds.midX, y: presenter.view.bounds.midY, width: 0, height: 0)
      popover.permittedArrowDirections = []
    }
    presenter.present(sheet, animated: true)
  }
}
