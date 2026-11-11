import { useLocalSearchParams } from "expo-router";
import QuizScreen from "@/components/tasksharing/QuizScreen";

// Opened from a phase, the quiz covers that phase only (phaseId).
export default function QuizRoute() {
  const { phaseId } = useLocalSearchParams<{ phaseId?: string }>();
  return <QuizScreen phaseId={phaseId} />;
}
