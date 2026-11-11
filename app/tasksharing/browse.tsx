import { useLocalSearchParams, Stack } from "expo-router";
import BrowseScreen from "@/components/tasksharing/BrowseScreen";
import { useProcedures } from "@/components/tasksharing/stores";

export default function BrowseRoute() {
  const { phaseId } = useLocalSearchParams<{ phaseId: string }>();
  const { phases, deleted } = useProcedures();
  const id = phaseId ?? phases[0]?.id ?? "";
  const phase = phases.find((p) => p.id === id) ?? deleted.find((p) => p.id === id);

  return (
    <>
      <Stack.Screen options={{ title: phase?.name ?? "Browse" }} />
      <BrowseScreen phaseId={id} />
    </>
  );
}
