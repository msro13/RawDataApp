// Home's Daily Challenge card (26 Dec 2026, the user: a component of its
// own; a row on the Challenge's card since 13 Dec 2026): the day's
// conditions, the same for every pilot, where the pilot stands today, the
// time to the next, and its own Fly. One line of the Challenge's sunlit words
// over a plain card: the sunset itself is the Challenge's (theme.ts's rule
// over INK).
import React from "react";

import LineCard from "./LineCard";

export default function DailyCard({
  conditions,
  status,
  reset,
  onFly,
}: {
  conditions: string;
  status: string;
  reset: string; // the time to the next day's
  onFly: () => void;
}) {
  return (
    <LineCard
      kicker={`Daily Challenge · next in ${reset}`}
      title={conditions}
      line={status}
      label={`Daily Challenge: ${conditions}. ${status}. Next in ${reset}.`}
      action="Fly"
      actionLabel="Fly the Daily Challenge"
      onPress={onFly}
    />
  );
}
