import ExpoModulesCore
import MapKit
import UIKit

// The map, satellite imagery with realistic elevation (Apple Maps' 3D), no
// labels, points of interest or controls, taking no touches. It lies in a
// view that turns it for the bank, inside a container cut to the
// windshield's outline (the glareshield's edge over the displays).
class AppleFlyoverView: ExpoView {
  private let container = UIView()
  private let turner = UIView()
  private let mapView = MKMapView()
  private let outlineLayer = CAShapeLayer()
  private var outline: [Double] = []
  private var mapFrame: [Double] = []
  private var bankDeg: Double = 0

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = true
    isUserInteractionEnabled = false
    container.clipsToBounds = true
    // A hazy sky where no imagery has come yet.
    container.backgroundColor = UIColor(red: 0.62, green: 0.74, blue: 0.86, alpha: 1)
    addSubview(container)
    container.addSubview(turner)
    turner.addSubview(mapView)

    mapView.isUserInteractionEnabled = false
    mapView.isZoomEnabled = false
    mapView.isScrollEnabled = false
    mapView.isRotateEnabled = false
    mapView.isPitchEnabled = false
    mapView.showsCompass = false
    mapView.showsScale = false
    mapView.showsUserLocation = false
    mapView.pointOfInterestFilter = .excludingAll
    mapView.preferredConfiguration = MKImageryMapConfiguration(elevationStyle: .realistic)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    container.frame = bounds
    layoutMap()
    updateOutline()
  }

  func setOutline(_ points: [Double]) {
    outline = points
    updateOutline()
  }

  func setMapFrame(_ frame: [Double]) {
    mapFrame = frame
    layoutMap()
  }

  func apply(_ c: FlyoverCamera) -> [String: Double] {
    if c.bank != bankDeg {
      bankDeg = c.bank
      turner.transform = CGAffineTransform(rotationAngle: CGFloat(-bankDeg * Double.pi / 180))
    }
    let centre = CLLocationCoordinate2D(latitude: c.latitude, longitude: c.longitude)
    let camera = MKMapCamera(lookingAtCenter: centre, fromDistance: c.distance, pitch: CGFloat(c.pitch), heading: c.heading)
    mapView.setCamera(camera, animated: false)
    let used = mapView.camera
    return [
      "pitch": Double(used.pitch),
      "distance": used.centerCoordinateDistance,
      "heading": used.heading,
      "altitude": used.altitude,
    ]
  }

  // The map in its frame, turning about its pivot; the whole view without one.
  private func layoutMap() {
    var rect = bounds
    var pivot = CGPoint(x: bounds.midX, y: bounds.midY)
    if mapFrame.count >= 6 {
      rect = CGRect(x: mapFrame[0], y: mapFrame[1], width: mapFrame[2], height: mapFrame[3])
      pivot = CGPoint(x: mapFrame[4], y: mapFrame[5])
    }
    if rect.width <= 0 || rect.height <= 0 {
      return
    }
    let turn = turner.transform
    turner.transform = .identity
    turner.layer.anchorPoint = CGPoint(x: (pivot.x - rect.minX) / rect.width, y: (pivot.y - rect.minY) / rect.height)
    turner.bounds = CGRect(x: 0, y: 0, width: rect.width, height: rect.height)
    turner.layer.position = pivot
    turner.transform = turn
    mapView.frame = turner.bounds
  }

  private func updateOutline() {
    if outline.count < 6 {
      container.layer.mask = nil
      return
    }
    let path = UIBezierPath()
    path.move(to: CGPoint(x: outline[0], y: outline[1]))
    var i = 2
    while i + 1 < outline.count {
      path.addLine(to: CGPoint(x: outline[i], y: outline[i + 1]))
      i += 2
    }
    path.close()
    outlineLayer.frame = container.bounds
    outlineLayer.path = path.cgPath
    container.layer.mask = outlineLayer
  }
}
