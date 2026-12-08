// The privacy policy the App Store listing links to
// (raw-data.expo.app/privacy). Every statement is checked against the code
// (version 1.6.0, 14 Nov 2026; the PIN gone on 20 Nov 2026; the photo,
// 8 Dec 2026: the camera and the library on request): no ads,
// analytics or tracking, and no account anywhere but on the device; kept
// on the device, the tester's profile (components/tester: the username,
// and the aircraft and seat if answered), the approach setup
// (components/flightgame/setup/store.ts), their procedures and results
// (components/tasksharing/stores.ts), the hints seen
// (components/flightgame/hints.ts) and the feedback sent
// (components/feedback); feedback leaves the device only as an email the
// tester sends from their own mail app; expo-updates' update checks, which
// carry a random installation ID (EAS-Client-ID); the web version on EAS
// Hosting; TestFlight's crash reports and feedback, which Apple passes on.
import React from "react";

import InfoPage, { SUPPORT_EMAIL, SUPPORT_MAILTO, type Section } from "@/components/InfoPage";

const SECTIONS: Section[] = [
  {
    paragraphs: [
      [
        "Fly the Bus is a flight training game. This policy explains what happens to your data when you use the app on iPhone or iPad, or its web version at raw-data.expo.app.",
      ],
    ],
  },
  {
    heading: "In short",
    paragraphs: [
      [
        "Fly the Bus has no ads, no analytics and no tracking, and the developer does not sell or share personal data. What you enter stays on your device. The developer receives only what you choose to send: your feedback, by email.",
      ],
    ],
  },
  {
    heading: "What stays on your device",
    paragraphs: [
      [
        "Your tester profile: your username, your photo if you added one, and the aircraft you fly and your seat if you gave them.",
      ],
      [
        "Your approach setup (distance, intercept, wind, turbulence, ceiling and stick sensitivity), your changes to the procedures, your practice and quiz results, which first-time hints you have seen, and a copy of the feedback you sent.",
      ],
      [
        "All of it is saved on your device only: in the app's own storage on iPhone and iPad, and in your browser's storage on the web. There is no account on a server. Reset tester profile, in Profile, removes your profile; deleting the app, or clearing the site's data in your browser, removes everything.",
      ],
    ],
  },
  {
    heading: "Feedback",
    paragraphs: [
      [
        "The Feedback tab writes your answers into an email in your own mail app, addressed to the developer. Nothing is sent unless you send that email.",
      ],
      [
        "The email carries your answers, your username, aircraft and seat, whether you agreed to be contacted, the app's version and your device's system version; and, as any email does, your email address and the name set in your mail app. The developer uses it to improve the app and, if you agreed, to reply to you. To have it deleted, write to the address below.",
      ],
    ],
  },
  {
    heading: "TestFlight",
    paragraphs: [
      [
        "If you installed the app through Apple's TestFlight, Apple passes on to the developer the crash reports and the feedback you send through TestFlight, with technical details of your device; if you were invited by email, the developer knows that address. ",
        { text: "Apple's privacy policy", href: "https://www.apple.com/legal/privacy/" },
        " covers TestFlight.",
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
        "Fly the Bus uses the camera or your photo library only when you add a profile photo in Profile, and only the one picture you take or choose. It is cut to a small square and replaces your initials. If you are signed in, it is also kept as your account's profile image, so it appears on your other iPhone or iPad. Remove Photo deletes it from your device and your account.",
      ],
      [
        "Fly the Bus does not use your microphone, location or contacts.",
      ],
    ],
  },
  {
    heading: "Children",
    paragraphs: [["Fly the Bus is made for pilots and is not directed at children."]],
  },
  {
    heading: "Changes",
    paragraphs: [["If this policy changes, the new version will appear on this page with a new date."]],
  },
  {
    heading: "Contact",
    paragraphs: [
      [
        "For any question about privacy, email the developer of Fly the Bus at ",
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
      description="What Fly the Bus keeps on your device and what you can send: no ads, analytics or tracking."
      updated="Last updated 8 December 2026"
      sections={SECTIONS}
    />
  );
}
