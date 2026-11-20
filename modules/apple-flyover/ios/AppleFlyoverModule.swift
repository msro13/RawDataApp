import ExpoModulesCore

// The flight game's windshield drawn by Apple Maps (decided 20 Nov 2026, the
// user: a test of the scenery with the native Apple Maps, satellite and 3D,
// at London Heathrow): a MapKit view of satellite imagery with realistic
// elevation, its camera set from JavaScript on every frame. JavaScript does
// the geometry (components/flightgame/outside/flyover.ts); this applies it.
public class AppleFlyoverModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AppleFlyover")

    View(AppleFlyoverView.self) {
      // The windshield's outline, x and y in turn, in the view's points: the
      // map shows inside it only. Fewer than three points: the whole view.
      Prop("outline") { (view: AppleFlyoverView, points: [Double]) in
        view.setOutline(points)
      }

      // Where the map lies in the view before the bank turns it: x, y,
      // width, height, then the point it turns about.
      Prop("mapFrame") { (view: AppleFlyoverView, frame: [Double]) in
        view.setMapFrame(frame)
      }

      // The camera, at once. Returns the camera MapKit used, as it limits
      // the pitch.
      AsyncFunction("setCamera") { (view: AppleFlyoverView, camera: FlyoverCamera) -> [String: Double] in
        return view.apply(camera)
      }
    }
  }
}

// A camera looking at a point on the ground from a distance, pitched from
// straight down, its heading in degrees true; the bank turns the picture.
struct FlyoverCamera: Record {
  @Field var latitude: Double = 0
  @Field var longitude: Double = 0
  @Field var distance: Double = 1000
  @Field var pitch: Double = 0
  @Field var heading: Double = 0
  @Field var bank: Double = 0
}
