import type { AppleFlyoverViewProps } from "./AppleFlyover.types";

// Apple Maps through MapKit is the iPhone's and the iPad's: none on the web.
export const flyoverAvailable = false;

export default function AppleFlyoverView(_props: AppleFlyoverViewProps) {
  return null;
}
