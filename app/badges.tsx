import React, { useEffect, useState } from "react";
import { useRouter } from "expo-router";

import BadgeGrid from "@/components/progress/BadgeGrid";
import { markSeen, seenBadgesStore, unseen } from "@/components/progress/seenStore";
import { useProgress } from "@/components/progress/useProgress";
import { SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import { BADGES, type Badge } from "@/data/badges";

const GROUPS: readonly { id: Badge["group"]; title: string }[] = [
  { id: "landing", title: "Landing" },
  { id: "training", title: "Training" },
  { id: "habit", title: "Flying often" },
];

// Every badge with what earns it (29 Dec 2026; a grid on Profile before),
// from Profile's card. The new ones keep their dot while the page is open,
// and are seen from then on.
export default function BadgesScreen() {
  const router = useRouter();
  const { badges } = useProgress();
  const [fresh] = useState(() => unseen(badges, seenBadgesStore.get()));
  useEffect(() => markSeen(badges), [badges]);
  return (
    <Sheet title="Badges" modal onClose={() => router.back()} intro={`${badges.size} of ${BADGES.length} earned`}>
      {GROUPS.map((g) => (
        <React.Fragment key={g.id}>
          <SectionLabel>{g.title}</SectionLabel>
          <BadgeGrid group={g.id} earned={badges} fresh={fresh} />
        </React.Fragment>
      ))}
    </Sheet>
  );
}
