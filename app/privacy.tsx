// The privacy policy the App Store listing links to. Rewritten on 13 Dec
// 2026 for the accounts and the services the app reaches; every statement
// is checked against the code as of that day:
// - on the device (textStore, photoStore): the tester's profile and photo,
//   the setup, the landings, approaches and drills (flightgame/landing,
//   debrief, failures), the procedures, quiz and flags (tasksharing), the
//   hints seen, the interviews and their recordings (interview/historyStore,
//   voiceFiles), the feedback sent;
// - signing in, iPhone and iPad only (components/account): Clerk, with Apple
//   or Google; the account's username and photo on Clerk (AccountNameSync,
//   AccountPhotoSync); our server's `accounts` and `devices` rows
//   (server/schema.sql, server/auth/handlers.ts: email, given and family
//   name, the identifierForVendor sent by /api/account/link);
// - the rankings (components/ranking, server/ranking): the Submission (name,
//   g, score, landedAt, clientId, appVersion), shown to anyone who asks;
// - the interview (server/interview): the setup (with the username) and the
//   transcript to Anthropic, with our random account ID as metadata.user_id;
//   no transcript kept, only interview_usage; the fleet manager's words to
//   ElevenLabs (at Listen, and each in a live interview, 22 Dec 2026),
//   interview_voice_usage; a spoken answer turned into text by
//   Apple's speech recognition on the device only (interview/speech.ts,
//   requiresOnDeviceRecognition), no audio kept or sent;
// - Delete account (Profile): Clerk's user, then every row above (ON DELETE
//   CASCADE);
// - shared challenges (community/invite.ts, countInvite.ts, 21 Dec 2026): the
//   username in the link unless turned off; invite_counts, a day's total per
//   step, nothing about who; shared_landings (sharedLanding.ts, 23 Dec 2026):
//   the report and the replay behind the link, no account, until it expires;
// - no ads, analytics or tracking SDK; feedback by the tester's own mail app;
//   expo-updates' installation ID; what Apple passes
//   on, from TestFlight and from its crash reports.
// The App Store Connect privacy answers that match it are in
// docs/store/app-privacy.md: change both together.
import React from "react";

import InfoPage, { SUPPORT_EMAIL, SUPPORT_MAILTO, type Section } from "@/components/InfoPage";

const SECTIONS: Section[] = [
  {
    paragraphs: [
      [
        "Runway 35 is a game where you fly an approach by hand, replay your landing and challenge a colleague. This policy explains how the developer of Runway 35 handles your data on iPhone, iPad, Android and the web.",
      ],
    ],
  },
  {
    heading: "In short",
    paragraphs: [
      [
        "Runway 35 has no ads. We do not track you across apps or websites, sell your personal data or share it for advertising. We count how often people use challenge links, and Expo counts installations of each update.",
      ],
      [
        "You can fly without an account. If you share a challenge, anyone with the link can see your landing report and replay until the link expires. If you have a username, turn off “Send it as” before sharing to leave it out of the link.",
      ],
      [
        "Signing in lets you post scores, join crews and save replays to your account. The optional command upgrade interview sends your answers to Anthropic to generate replies. With your permission, ElevenLabs reads those replies aloud.",
      ],
      [
        "For privacy questions or requests, email ",
        { text: SUPPORT_EMAIL, href: SUPPORT_MAILTO },
        ".",
      ],
    ],
  },
  {
    heading: "What stays on your device",
    paragraphs: [
      [
        "Your profile (your username, your photo if you added one, and the aircraft and seat if you gave them), your approach setup, the landings, approaches and memory-item drills you flew with their debriefs, your Career progress, your changes to the procedures, your quiz results and the questions you flagged, the first-time hints you have seen, the interviews you held with their recordings, and a copy of the feedback you sent.",
      ],
      [
        "These are saved in the app's own storage on your device, or in your browser's storage on the web, and are not sent to us except as described below. Reset local profile in Profile → Settings removes your profile and stops the daily reminder. It leaves local practice history in place. Delete the app or clear the site’s data in your browser to remove local history.",
      ],
    ],
  },
  {
    heading: "Signing in",
    paragraphs: [
      [
        "On iPhone and iPad you can sign in with Apple or with Google. You can fly challenges and save replays on your device without an account. Posting scores, joining crews, sharing saved replays through your profile and using the interview require sign-in. Android and the web version have no sign-in.",
      ],
      [
        "Sign-in is handled by Clerk, our account provider. Clerk receives from Apple or Google your email address (with Apple, this can be a private relay address that hides your real one), your name if they share it, and an identifier for your Apple or Google account. Clerk also keeps the username you use in the app and, if you added one, your profile photo, so that they appear on your other iPhone or iPad, and it records your sign-ins (such as the time, IP address and device type) to keep your account secure.",
      ],
      [
        "Our own server keeps, for your account: a random account number, your Clerk user identifier, your email address, your first and last name if known, and when the account was created and last signed in. When you sign in on an iPhone or iPad, the app also sends that device's identifier for this app's developer (an identifier Apple gives apps, which is not your device's serial number or advertising identifier), which our server keeps with the device type and the dates it was first and last seen, to link the device to your account.",
      ],
    ],
  },
  {
    heading: "The ranking",
    paragraphs: [
      [
        "While you are signed in, the app sends our server your best Challenge landing and your best Daily Challenge landing of each day: your username, the landing's touchdown load factor (its g figure), its score, when you flew it, an identifier for that landing and the app's version.",
      ],
      [
        "The Challenge and Daily rankings are public. Anyone who opens them can see each pilot’s username, place, g figure, score and date. Choose a username you are happy for others to see.",
      ],
    ],
  },
  {
    heading: "Challenges, crews and replays",
    paragraphs: [
      ["When you choose to share a challenge, anyone with the link can read its settings, weather seed, expiry, landing score, g figure, centreline offset and touchdown distance. It also carries your username, if you have chosen one, unless you turn off “Send it as” on the sharing sheet. The link carries no account or device identifier. It works through its expiry date, at most 30 days. So that the link can show your landing’s report and replay, sharing also sends our server the touchdown’s figures, the flight path, the aircraft’s movements, the aircraft shown and the weather. Anyone with the link can watch them. They are kept without your name, account or device, so we cannot tell whose they are, and are not available after the expiry date. Deleting an account cannot recall links, images or clips others have received."],
      ["To see whether challenges are used, our server keeps a daily total of how many were sent, opened, flown and answered, how many pilots sent their first, and how many people tapped Get Runway 35. Each adds one to that day’s total. The totals hold nothing about you, your device or your landing, and cannot be traced back to you. Your device remembers which links it has counted, so that none is counted twice."],
      ["Your automatic personal best and the replays saved on this device, as a guest or without a connection, stay on it. Anyone using this device profile can watch them. When you export an image or video, you choose where it goes. The optional Daily reminder is scheduled locally."],
      ["When you save a replay while signed in, we store its flight path, aircraft movements, the aircraft shown, weather, score, time and any playable challenge with your account. Saved replays start private. Crews lets everyone who currently shares a crew with you watch, including new members. Public lets anyone with the link watch. Viewers can export clips and share challenge links. Your device keeps a copy of them, so that you can watch without a connection, until you sign out. You can change access or delete recordings in Profile → Replays. Deleting your account removes your saved recordings. These changes cannot recall copies already shared."],
      ["Posting a weekly result sends your username, score, centreline offset and stability flag for the entry to our server. We keep the best points, name, time and associated account for each event, and award winner badges. Public event results are visible to everyone. A featured guest’s name and result can also appear as the target."],
      ["For private crews we store the crew name, invitation code, member accounts and any challenge set for that week. Crew boards and challenges are visible to members. Anyone with a valid code can join. Leaving removes your crew results and any challenge you set, including its board. Deleting a crew or its owner’s account removes the whole crew. Deleting your account removes your memberships, results and badges."],
    ],
  },
  {
    heading: "The command upgrade interview",
    paragraphs: [
      [
        "In the interview an AI fleet manager, Claude by Anthropic, asks you questions and a coach comments on your answers. Each time you answer, the app sends the interview so far, through our server, to Anthropic so that it can write the next reply: the interview's settings (aircraft, focus and length), your username for the greeting, the questions and your answers. In a live interview it is sent once more after each answer, and at the end, for the coach. With it goes the random account number from our server, so that Anthropic can detect misuse; not your name or email address.",
      ],
      [
        "Our server does not keep the interview. It keeps only how many turns you used each day and the size of the requests, to apply the daily limit and pay for the service. Anthropic uses the interview only to provide its service to us: under its commercial terms it does not train its models on it, and it deletes it within 30 days, unless it is flagged for breaking Anthropic's usage policy, which can be kept longer. Please do not type or say information about other people or anything confidential to your airline.",
      ],
      [
        "Listen sends the text of that fleet manager's message, through our server, to ElevenLabs, which turns it into speech; in a live interview, which is spoken, every message of theirs goes there. Your own answers and your voice are not sent to ElevenLabs. Our server keeps only how many characters were spoken for you each day, for the daily limit. The interviews and their recordings are kept on your device.",
      ],
      [
        "On iPhone and iPad you can also speak an answer instead of typing it. Your iPhone's own speech recognition turns your voice into text on the device: the sound of your voice is not recorded, kept or sent anywhere, to us, Apple or anyone else. In a written interview the words appear in the answer field and are sent to Anthropic only when you send the answer, as typed words are. In a live interview the microphone opens by itself after each question and closes when your answer ends, and the words are then sent to Anthropic straight away. It never listens while the app is in the background.",
      ],
      [
        "The app asks your permission before anything is sent: before your first interview for Anthropic, and the first time you tap Listen or start a live interview for ElevenLabs. Without ElevenLabs, a live interview shows the questions in writing. You can withdraw either at any time in Profile's Settings, under Command interview; nothing more is sent after that, and the interviews already on your device stay there until you delete them.",
      ],
    ],
  },
  {
    heading: "Feedback",
    paragraphs: [
      [
        "Feedback, in Profile, writes your answers into an email in your own mail app, addressed to us. Nothing is sent unless you send that email.",
      ],
      [
        "The email carries your answers, the quiz questions you flagged, your username, aircraft and seat, whether you agreed to be contacted, the app's version and your device's system version; and, as any email does, your email address and the name set in your mail app. We use it to improve the app and, if you agreed, to reply to you.",
      ],
    ],
  },
  {
    heading: "Who processes your data for us",
    paragraphs: [
      [
        "We use these providers to run the app. Each receives only what its part needs, and each has its own privacy policy:",
      ],
      [
        { text: "Clerk", href: "https://clerk.com/legal/privacy" },
        " signs you in and keeps your account's sign-in details, username and photo.",
      ],
      [
        { text: "Apple", href: "https://www.apple.com/legal/privacy/" },
        " and ",
        { text: "Google", href: "https://policies.google.com/privacy" },
        " confirm who you are when you sign in with them.",
      ],
      [
        { text: "Cloudflare", href: "https://www.cloudflare.com/privacypolicy/" },
        " runs our server and its database (accounts, devices, rankings and daily usage), and hosts the web version.",
      ],
      [
        { text: "Anthropic", href: "https://www.anthropic.com/legal/privacy" },
        " writes the fleet manager's and the coach's replies in the interview.",
      ],
      [
        { text: "ElevenLabs", href: "https://elevenlabs.io/privacy-policy" },
        " reads the fleet manager's messages aloud.",
      ],
      [
        { text: "Expo", href: "https://expo.dev/privacy" },
        " delivers the app's updates and hosts a copy of the web version.",
      ],
      [
        "These providers may process data in the United States and other countries. Where the law requires it, the transfer is covered by the providers' data processing terms, such as the European Commission's standard contractual clauses.",
      ],
    ],
  },
  {
    heading: "App updates",
    paragraphs: [
      [
        "To receive improvements, the app asks Expo's update service whether a newer version of its code exists. That request carries the technical details needed to deliver the update: the app's version, the platform, the update channel and a random installation identifier created by the update software, which is not linked to your account. Expo also uses that identifier to count how many installations have each update, and receives an error report if an update fails to start.",
      ],
    ],
  },
  {
    heading: "The web version",
    paragraphs: [
      [
        "The web version is hosted by Cloudflare and Expo. Like any website, their servers receive standard request information, such as your IP address and browser type, to deliver the pages. It sets no advertising or analytics cookies.",
      ],
    ],
  },
  {
    heading: "Reports from Apple",
    paragraphs: [
      [
        "Apple may pass on to us crash reports and the feedback you send through Apple, with technical details of your device. If we invited you by email to install the app through Apple, we know that address. ",
        { text: "Apple's privacy policy", href: "https://www.apple.com/legal/privacy/" },
        " covers what Apple collects.",
      ],
    ],
  },
  {
    heading: "Permissions",
    paragraphs: [
      [
        "Camera and photos: only when you add a profile photo in Profile, and only the one picture you take or choose. It is cut to a small square. If you are signed in, it is also kept on your account, as described above. Remove Photo deletes it from your device and your account.",
      ],
      [
        "Motion: if you fly by tilting the phone, the app reads its motion sensors on the device. Nothing from them is sent anywhere.",
      ],
      [
        "Microphone and speech recognition: only while you speak an answer in the command interview: after you tap the microphone, or after each question of a live interview you started. Your voice is turned into text on your device and is not recorded or sent anywhere.",
      ],
      [
        "Runway 35 does not use your location or contacts.",
      ],
    ],
  },
  {
    heading: "How long we keep it",
    paragraphs: [
      [
        "Your account, its linked devices, your ranking entries and the daily usage counts are kept until you delete your account. A ranking entry is replaced when you beat it. Feedback emails are kept for as long as they help improve the app, unless you ask us to delete them. Our providers keep their own records, such as security logs, as their privacy policies describe.",
      ],
    ],
  },
  {
    heading: "Your choices and rights",
    paragraphs: [
      [
        "You can use Runway 35 without signing in, sign out at any time, change your username, and remove your photo, all in Profile and its Settings. Delete account, in Profile's Settings, deletes your account at Clerk and, on our server, your account, its devices, your ranking entries and your usage counts, at once. Copies of account replays are removed from this device. Your local logbook and practice history stay.",
      ],
      [
        "We use your data to provide the features you choose to use, and to keep the service secure and within its daily limits. Depending on where you live, for example in the European Economic Area or the United Kingdom, you may have the right to access, correct, delete or receive a copy of your data, to object to or restrict its use, and to complain to your data protection authority. To use any of these rights, or to have your feedback emails deleted, write to us at the address below.",
      ],
    ],
  },
  {
    heading: "Children",
    paragraphs: [["Runway 35 is made for pilots and is not directed at children. We do not knowingly collect personal data from children under 13, or under 16 where local law sets that age."]],
  },
  {
    heading: "Changes",
    paragraphs: [["If this policy changes, the new version will appear on this page with a new date."]],
  },
  {
    heading: "Contact",
    paragraphs: [
      [
        "For any question about privacy, email the developer of Runway 35 at ",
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
      description="How Runway 35 handles your data, who can see your landings and replays, and how to delete your account or contact us."
      updated="Last updated 27 December 2026"
      sections={SECTIONS}
    />
  );
}
