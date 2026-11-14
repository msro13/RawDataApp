import { useLocalSearchParams } from "expo-router";
import PracticeScreen from "@/components/tasksharing/PracticeScreen";
import { useHydrated } from "@/components/ui/useHydrated";

// Opened from a phase, the practice starts there (phaseId). The web's
// static page is made without it: it stays empty until the page is live
// (see browse.tsx).
export default function PracticeRoute() {
  const { phaseId } = useLocalSearchParams<{ phaseId?: string }>();
  const hydrated = useHydrated();
  if (!hydrated) return null;
  return <PracticeScreen initialPhaseId={phaseId} />;
}
