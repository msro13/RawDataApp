import { requireNativeView, requireOptionalNativeModule } from "expo";
import * as React from "react";

import type { AppleFlyoverViewProps } from "./AppleFlyover.types";

// The native view is in the builds made since it was added (3.0 (32) on): an
// update reaching an older build finds none, and the game keeps its own
// windshield.
export const flyoverAvailable = requireOptionalNativeModule("AppleFlyover") != null;

const NativeView: React.ComponentType<AppleFlyoverViewProps> | null = flyoverAvailable
  ? requireNativeView<AppleFlyoverViewProps>("AppleFlyover")
  : null;

export default function AppleFlyoverView(props: AppleFlyoverViewProps) {
  return NativeView ? <NativeView {...props} /> : null;
}
