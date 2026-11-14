// The support page the App Store listing links to
// (raw-data.expo.app/support): what the app is, how to reach the developer,
// a few answers, and the disclaimer that Raw Data Flight is not affiliated
// with Airbus.
import type { Href } from "expo-router";
import React from "react";

import InfoPage, { SUPPORT_EMAIL, SUPPORT_MAILTO, type Section } from "@/components/InfoPage";

const SECTIONS: Section[] = [
  {
    paragraphs: [
      [
        "Raw Data Flight is a hand-flying trainer for raw-data ILS approaches in an A320-type airliner. Set up the approach (distance, intercept angle, wind, turbulence and ceiling), then fly it with the sidestick, thrust levers, flaps, gear and speedbrake, on a primary flight display and a navigation display with the view ahead.",
      ],
    ],
  },
  {
    heading: "Get help",
    paragraphs: [
      [
        "Email the developer at ",
        { text: SUPPORT_EMAIL, href: SUPPORT_MAILTO },
        ". Please include your device, its iOS or iPadOS version, and what happened. You will get a reply as soon as possible.",
      ],
      [
        "For ideas and opinions, use the Feedback tab: it writes your answers into an email to the developer, which you send from your own mail app.",
      ],
    ],
  },
  {
    heading: "Common questions",
    paragraphs: [
      [
        "Where is the navigation display? Swipe left across the primary flight display; swipe right to come back. The two dots at the top of the game screen do the same.",
      ],
      [
        "How do I restart or leave an approach? Use the restart and close buttons at the top of the game screen. In flight they ask for a second tap, so a slip of the thumb does not end the approach.",
      ],
      [
        "There is no sound: check the volume and the silent mode, and that the sound button at the top of the game screen is not muted.",
      ],
      [
        "Can I fly it in a browser? Yes: open raw-data.expo.app in Safari or Chrome. On iPhone or iPad, use Share, then Add to Home Screen, to open it full screen.",
      ],
      [
        "The app forgets my profile or my setup: they are saved on the device. In a browser, private browsing or clearing the site's data removes them.",
      ],
    ],
  },
  {
    heading: "Privacy",
    paragraphs: [
      [
        "Raw Data Flight has no ads, analytics or tracking: your profile and results stay on your device, and the developer receives only the feedback you send. Read the ",
        { text: "privacy policy", href: "/privacy" as Href },
        ".",
      ],
    ],
  },
  {
    heading: "Disclaimer",
    paragraphs: [
      [
        "Raw Data Flight is a training aid and a game. It is not approved training material and does not replace your operator's manuals or training. Raw Data Flight is not affiliated with, endorsed by or sponsored by Airbus. Airbus and A320 are trademarks of their owner.",
      ],
    ],
  },
];

export default function SupportScreen() {
  return (
    <InfoPage
      title="Support"
      description="Help with Raw Data Flight, the hand-flying trainer for raw-data ILS approaches."
      sections={SECTIONS}
    />
  );
}
