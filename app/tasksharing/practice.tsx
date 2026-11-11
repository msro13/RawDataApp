import { useLocalSearchParams } from "expo-router";
import PracticeScreen from "@/components/tasksharing/PracticeScreen";

// Opened from a phase, the practice starts there (phaseId).
export default function PracticeRoute() {
  const { phaseId } = useLocalSearchParams<{ phaseId?: string }>();
  return <PracticeScreen initialPhaseId={phaseId} />;
}
