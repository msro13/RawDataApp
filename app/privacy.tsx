// The privacy policy the App Store listing links to
// (raw-data.expo.app/privacy). Every statement is checked against the code:
// no accounts, analytics or tracking; the approach setup saved on the
// device (components/flightgame/setup/store.ts, store.web.ts); expo-updates'
// update checks, which carry a random installation ID (EAS-Client-ID); the
// web version on EAS Hosting.
import React from "react";

import InfoPage, { SUPPORT_EMAIL, SUPPORT_MAILTO, type Section } from "@/components/InfoPage";

const SECTIONS: Section[] = [
  {
    paragraphs: [
      [
        "Raw Data Flight is a flight training game. This policy explains what happens to your data when you use the app on iPhone or iPad, or its web version at raw-data.expo.app.",
      ],
    ],
  },
  {
    heading: "What is collected",
    paragraphs: [
      [
        "Nothing personal. Raw Data Flight has no accounts, no ads, no analytics and no tracking. The developer of Raw Data Flight does not collect, sell or share any personal data.",
      ],
    ],
  },
  {
    heading: "What stays on your device",
    paragraphs: [
      [
        "The app remembers your approach setup (distance, angle, wind, visibility and stick sensitivity) so the next approach starts from the same choices. They are saved on your device only: in the app's own storage on iPhone and iPad, and in your browser's storage on the web. Deleting the app, or clearing the site's data in your browser, removes them.",
      ],
    ],
  },
  {
    heading: "App updates",
    paragraphs: [
      [
        "To receive improvements, the app asks Expo's update service whether a newer version of its code exists. That request carries the technical details needed to deliver the update: the app's version, the platform, the update channel and a random installation identifier created by the update software. None of it identifies you. ",
        { text: "Expo's privacy policy", href: "https://expo.dev/privacy" },
        " covers that service.",
      ],
    ],
  },
  {
    heading: "The web version",
    paragraphs: [
      [
        "The web version is hosted by Expo (EAS Hosting). Like any website, its servers receive standard request information, such as your IP address and browser type, to deliver the pages.",
      ],
    ],
  },
  {
    heading: "Permissions",
    paragraphs: [
      [
        "Raw Data Flight does not use your camera, microphone, location, contacts or photos. It only plays sound.",
      ],
    ],
  },
  {
    heading: "Children",
    paragraphs: [["Because Raw Data Flight collects no personal data, it collects none from children either."]],
  },
  {
    heading: "Changes",
    paragraphs: [["If this policy changes, the new version will appear on this page with a new date."]],
  },
  {
    heading: "Contact",
    paragraphs: [
      [
        "For any question about privacy, email the developer of Raw Data Flight at ",
        { text: SUPPORT_EMAIL, href: SUPPORT_MAILTO },
        ".",
      ],
    ],
  },
];

export default function PrivacyScreen() {
  return (
    <InfoPage
      title="Privacy policy"
      description="Raw Data Flight collects no personal data: no accounts, ads, analytics or tracking."
      updated="Last updated 10 November 2026"
      sections={SECTIONS}
    />
  );
}
