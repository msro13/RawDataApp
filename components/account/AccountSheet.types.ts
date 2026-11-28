// What the sign-in sheet reports when it is done: signed in, with the
// username the account gives or the pilot typed when it had none (null:
// "Pilot" stays), or skipped (null).
export type SignedIn = { name: string | null };

export type AccountSheetProps = {
  onDone: (signedIn: SignedIn | null) => void;
  skipLabel: string;
  // The username now (signing in from Profile); unset in the onboarding,
  // where it is still the default.
  currentName?: string;
};
