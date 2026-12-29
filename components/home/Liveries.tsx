// The aircraft the pilot can fly, as Support's devices (29 Dec 2026): each
// livery's picture over its name, the chosen one ticked. The same choice as
// the swipe on the page's head.
import React from "react";
import { Image, StyleSheet } from "react-native";

import { DEFAULT_GAME_LIVERY, GAME_LIVERIES, LIVERY_INFO } from "@/components/aircraft/choice";
import { LIVERY_STILLS } from "@/components/aircraft/stills";
import { setGameLivery, useGameLivery } from "@/components/aircraft/store";
import { Shelf, ShelfCard } from "@/components/tester/Cards";

export default function Liveries({ cardWidth }: { cardWidth: number }) {
  const livery = useGameLivery() ?? DEFAULT_GAME_LIVERY;
  return (
    <Shelf>
      {GAME_LIVERIES.map((l) => (
        <ShelfCard
          key={l}
          width={cardWidth}
          picture={<Image source={LIVERY_STILLS[l]} resizeMode="contain" style={styles.picture} />}
          title={`Airbus ${LIVERY_INFO[l].aircraft}`}
          detail={LIVERY_INFO[l].name}
          on={l === livery}
          onPress={() => setGameLivery(l)}
        />
      ))}
    </Shelf>
  );
}

const styles = StyleSheet.create({
  // The stills leave air round the aircraft: drawn larger than the card's
  // words, so it fills the card's width.
  picture: {
    width: "118%",
    height: 84,
    marginVertical: 4,
  },
});
