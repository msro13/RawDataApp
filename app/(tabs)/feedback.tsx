import React from "react";

import FeedbackForm from "@/components/feedback/FeedbackForm";
import Sheet from "@/components/tester/Sheet";

// The testers' feedback (decided 13 Nov 2026, the user: "very important").
export default function FeedbackTab() {
  return (
    <Sheet title="Feedback">
      <FeedbackForm />
    </Sheet>
  );
}
