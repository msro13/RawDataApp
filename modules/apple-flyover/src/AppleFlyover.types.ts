import type { Ref } from "react";
import type { StyleProp, ViewStyle } from "react-native";

// A camera looking at a point on the ground from `distance` metres, its
// pitch in degrees from straight down, its heading in degrees true; `bank`
// (degrees, right wing down) turns the picture.
export type FlyoverCamera = {
  latitude: number;
  longitude: number;
  distance: number;
  pitch: number;
  heading: number;
  bank: number;
};

// The camera MapKit used: it limits the pitch (keeping the point and the
// distance). Metres and degrees.
export type UsedCamera = { pitch: number; distance: number; heading: number; altitude: number };

export type AppleFlyoverHandle = { setCamera: (camera: FlyoverCamera) => Promise<UsedCamera> };

export type AppleFlyoverViewProps = {
  style?: StyleProp<ViewStyle>;
  // The windshield's outline, x and y in turn, in the view's points; fewer
  // than three points: the whole view.
  outline: number[];
  // The map's frame before the bank turns it: x, y, width, height, then the
  // point it turns about.
  mapFrame: number[];
  ref?: Ref<AppleFlyoverHandle>;
};
