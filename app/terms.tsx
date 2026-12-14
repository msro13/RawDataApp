// The terms of use (13 Dec 2026, the user: the pages runway35.com needs to
// comply, beside the privacy policy and support). Apple's standard licence
// (EULA) stays the app's licence; these add what it does not say: the game
// is not training material, the public username and the ranking's rules,
// the AI interview, accounts. Keep them in step with app/privacy.tsx.
import React from "react";

import InfoPage, { SUPPORT_EMAIL, SUPPORT_MAILTO, type Section } from "@/components/InfoPage";

const SECTIONS: Section[] = [
  {
    paragraphs: [
      [
        "These terms apply when you use Runway 35 on iPhone, iPad or Android, or in a web browser. If you got the app from the App Store, ",
        { text: "Apple's standard licence agreement", href: "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/" },
        " also applies; where the two differ for an app from the App Store, Apple's agreement wins. By using the app you accept these terms. If you do not, please do not use it.",
      ],
    ],
  },
  {
    heading: "A game, not training",
    paragraphs: [
      [
        "Runway 35 is a game and a study aid. It is not approved training material, a flight simulator certified by any authority, or a source of operational procedures. Its aircraft, procedures, callouts and debriefs are simplified and may be wrong. Always follow your operator's manuals, your training and your authority's rules. Runway 35 is not affiliated with, endorsed by or sponsored by Airbus or any airline.",
      ],
    ],
  },
  {
    heading: "Your account",
    paragraphs: [
      [
        "Signing in is optional. If you sign in, keep your Apple or Google account secure: whoever can sign in to it can use your Runway 35 account. You can delete your account at any time in Profile, under Settings.",
      ],
    ],
  },
  {
    heading: "Your username and the ranking",
    paragraphs: [
      [
        "Your username is shown to everyone on the rankings. Do not use a name that is offensive, hateful, sexual, impersonates someone else or an airline, or contains contact details or advertising.",
      ],
      [
        "Rankings must reflect landings you flew yourself in the app. Do not alter the app, send results to our server by other means, or interfere with the server or other pilots' use of it.",
      ],
      [
        "We may remove or rename a username, remove a ranking entry, or close an account that breaks these rules, without notice. To report a username, email us at the address below with the name and the ranking it appears on.",
      ],
    ],
  },
  {
    heading: "The command upgrade interview",
    paragraphs: [
      [
        "The fleet manager and the coach are an AI (Claude, by Anthropic). Their questions, feedback and verdicts are generated automatically, can be wrong or incomplete, and are not the view of any airline or of us. They are practice only and do not predict the result of a real assessment.",
      ],
      [
        "Do not type information about other people or anything confidential to your airline, and do not try to make the AI produce harmful content. Each account has a daily limit, and we may change or end the interview at any time.",
      ],
    ],
  },
  {
    heading: "The app and its content",
    paragraphs: [
      [
        "The app, its code, pictures, sounds and texts belong to us or to those who licensed them to us. You may use the app for your own, non-commercial use. Third-party materials are used under their own licences.",
      ],
    ],
  },
  {
    heading: "No warranty",
    paragraphs: [
      [
        "The app is provided as it is and as available. We do our best to keep it working, but we do not promise that it will be free of errors, always available, or keep your results. To the extent the law allows, we are not liable for any loss arising from your use of the app, or from relying on its content. Nothing in these terms limits rights you have as a consumer that cannot be limited by contract.",
      ],
    ],
  },
  {
    heading: "Changes",
    paragraphs: [
      [
        "We may update these terms as the app changes. The new version will appear on this page with a new date, and using the app after that means you accept it.",
      ],
    ],
  },
  {
    heading: "Contact",
    paragraphs: [
      [
        "For any question about these terms, or to report a username, email the developer of Runway 35 at ",
        { text: SUPPORT_EMAIL, href: SUPPORT_MAILTO },
        ".",
      ],
    ],
  },
];

export default function TermsScreen() {
  return (
    <InfoPage
      title="Terms of use"
      description="The rules for using Runway 35: a game, not training; the public ranking; the AI interview."
      updated="Last updated 13 December 2026"
      sections={SECTIONS}
    />
  );
}
