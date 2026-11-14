import { useLocalSearchParams } from "expo-router";
import QuizScreen from "@/components/tasksharing/QuizScreen";
import { useHydrated } from "@/components/ui/useHydrated";

// Opened from a phase, the quiz covers that phase only (phaseId). The
// web's static page is made without it: it stays empty until the page is
// live (see browse.tsx).
export default function QuizRoute() {
  const { phaseId } = useLocalSearchParams<{ phaseId?: string }>();
  const hydrated = useHydrated();
  if (!hydrated) return null;
  return <QuizScreen phaseId={phaseId} />;
}
