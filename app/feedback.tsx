import React from "react";
import { useRouter } from "expo-router";

import FeedbackForm from "@/components/feedback/FeedbackForm";
import Sheet from "@/components/tester/Sheet";

// The pilots' feedback (decided 13 Nov 2026, the user: "very important").
// A tab until 14 Dec 2026, then a modal sheet from Profile (the user:
// "feedback shouldn't occupy one of the 4 precious buttons").
export default function FeedbackScreen() {
  const router = useRouter();
  return (
    <Sheet title="Feedback" intro="Tell us what works, what does not and what you want next. Every message is read." modal onClose={() => router.back()}>
      <FeedbackForm />
    </Sheet>
  );
}
