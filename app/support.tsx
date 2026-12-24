// The support page the App Store listing links to
// (runway35.com/support since 13 Dec 2026; raw-data.expo.app/support before): what the app is, how to reach the developer,
// a few answers, and the disclaimer that Runway 35 is not affiliated
// with Airbus.
import type { Href } from "expo-router";
import React from "react";

import InfoPage, { SUPPORT_EMAIL, SUPPORT_MAILTO, type Section } from "@/components/InfoPage";

const SECTIONS: Section[] = [
  {
    paragraphs: [
      [
        "Runway 35 is a hand-flying trainer for raw-data ILS approaches in an A320-type airliner. Set up the approach (distance, intercept angle, wind, turbulence and ceiling), then fly it with the sidestick, thrust levers, flaps, gear and speedbrake, on a primary flight display and a navigation display with the view ahead.",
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
        "For ideas and opinions, use Feedback in Profile: it writes your answers into an email to the developer, which you send from your own mail app.",
      ],
    ],
  },
  {
    heading: "Common questions",
    paragraphs: [
      [
        "How do I challenge a colleague? After a qualifying Challenge or Daily landing, choose Challenge a colleague on the report. After a customised approach it is in the debrief. Send the link: it opens your landing’s report and replay in Runway 35 on an iPhone or iPad that has the app, and in a browser anywhere else. Or pass the device to a guest. To send the replay itself, open Replay and choose Share replay in the ••• menu. Turn off Send it as to leave your name out. Friendly matches compare scores out of 100.",
      ],
      [
        "Where are the weekly events? Open Ranking, then Community. Anyone can practise. Sign in on iPhone or iPad to post a score or join a crew. Enter the code from the crew owner there.",
      ],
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
        "Can I fly it in a browser? Yes: open runway35.com in Safari or Chrome. On iPhone or iPad, use Share, then Add to Home Screen, to open it full screen.",
      ],
      [
        "How do I delete my account? In Profile, tap Delete account. It deletes your sign-in and, on our server, your account and your ranking entries at once. What is saved on the device stays until you reset your profile or delete the app.",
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
        "Runway 35 has no ads, analytics or tracking. Your profile and results stay on your device; optional sign-in adds your best landings to the ranking. You choose when to share invitations, join crews or post event results. The interview sends your answers to Anthropic’s AI. Read the ",
        { text: "privacy policy", href: "/privacy" as Href },
        ".",
      ],
    ],
  },
  {
    heading: "Disclaimer",
    paragraphs: [
      [
        "Runway 35 is a training aid and a game. It is not approved training material and does not replace your operator's manuals or training. Runway 35 is not affiliated with, endorsed by or sponsored by Airbus. Airbus and A320 are trademarks of their owner.",
      ],
    ],
  },
];

export default function SupportScreen() {
  return (
    <InfoPage
      title="Support"
      description="Help with Runway 35, the hand-flying trainer for raw-data ILS approaches."
      sections={SECTIONS}
    />
  );
}
