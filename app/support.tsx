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
        "Fly a raw-data ILS approach by hand, replay your landing, challenge a colleague or practise systems and procedures. Choose an A320 or A350 and its livery on Home. The aircraft and seat in Settings describe what you fly at work.",
      ],
    ],
  },
  {
    heading: "Get help",
    paragraphs: [
      [
        "Email the developer at ",
        { text: SUPPORT_EMAIL, href: SUPPORT_MAILTO },
        ". Please include your device, its operating system or browser version, and what happened. You will get a reply as soon as possible.",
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
        "How do I challenge a colleague? After a qualifying Challenge or Daily landing, tap Share at the top right of the report. For a customised approach, open the debrief. Choose Challenge a colleague to share a 30-day link. Turn off Send it as to leave your name out. A colleague can fly in the app or a browser without signing in. For a local match, choose Pass the controls. To share a replay first, choose Share replay in the replay’s ••• menu.",
      ],
      [
        "How do I win? In a friendly match the higher score out of 100 wins. A softer touchdown can still lose points for other parts of the landing. The Challenge and Daily rankings put the lowest qualifying touchdown g first.",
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
        "How do I delete my account? Go to Profile → Settings → Delete account. This removes your sign-in, server account, saved account replays and ranking entries. Your local logbook and practice history stay on this device. Reset local profile clears your profile and stops the daily reminder.",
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
        "You can fly without signing in. Runway 35 has no ads or tracking. We count challenge activity in anonymous daily totals. If you sign in, your best Challenge landings appear in the public rankings. You choose when to share invitations, join crews or post event results. Your logbook and quizzes stay on your device. The interview sends your answers to Anthropic with your permission. Read the ",
        { text: "privacy policy", href: "/privacy" as Href },
        ".",
      ],
    ],
  },
  {
    heading: "Disclaimer",
    paragraphs: [
      [
        "Runway 35 is a training aid and a game. It is not approved training material and does not replace your operator's manuals or training. Runway 35 is not affiliated with, endorsed by or sponsored by Airbus. Airbus, A320 and A350 are trademarks of their owner.",
      ],
    ],
  },
];

export default function SupportScreen() {
  return (
    <InfoPage
      title="Support"
      description="Get help with Runway 35, landing replays, challenges and your account."
      sections={SECTIONS}
    />
  );
}
