import { useLocalSearchParams, Stack } from "expo-router";
import BrowseScreen from "@/components/tasksharing/BrowseScreen";
import { useProcedures } from "@/components/tasksharing/stores";
import { useHydrated } from "@/components/ui/useHydrated";

export default function BrowseRoute() {
  const { phaseId } = useLocalSearchParams<{ phaseId: string }>();
  const { phases, deleted } = useProcedures();
  // The web's static page is made without the address's phase: it stays
  // empty until the page is live, or it would show the first phase and
  // then fail to hydrate as another (React error #418).
  const hydrated = useHydrated();
  const id = phaseId ?? phases[0]?.id ?? "";
  const phase = phases.find((p) => p.id === id) ?? deleted.find((p) => p.id === id);

  if (!hydrated) return null;
  return (
    <>
      <Stack.Screen options={{ title: phase?.name ?? "Browse" }} />
      <BrowseScreen phaseId={id} />
    </>
  );
}
