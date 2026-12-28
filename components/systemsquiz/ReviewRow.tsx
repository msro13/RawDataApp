import React from "react";
import { useRouter } from "expo-router";

import { useLook } from "@/components/ui/scheme";
import { Row } from "@/components/tester/Cards";
import { A320_SYSTEMS_QUESTIONS } from "@/data/a320Systems";
import { reviewQuestions, SYSTEMS_QUIZ_LENGTH, type SystemsResult } from "./quiz";

export default function ReviewRow({ results }: { results: readonly SystemsResult[] }) {
  const router = useRouter();
  const { HOME } = useLook();
  const count = reviewQuestions(results, A320_SYSTEMS_QUESTIONS).length;
  if (!count) return null;
  const size = Math.min(count, SYSTEMS_QUIZ_LENGTH);
  return (
    <Row
      icon="replay"
      tint={HOME.sky}
      title="Review missed questions"
      detail={`A320 systems · ${size === 1 ? "1 question" : `${size} questions`}${count > size ? ` of ${count}` : ""} · Unscored`}
      onPress={() => router.push({ pathname: "/systemsquiz", params: { review: "1" } })}
    />
  );
}
