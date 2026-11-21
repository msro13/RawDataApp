// What the sign-in sheet reports when it is done: signed in, with the
// account's first name (null if it gives none), or skipped (null).
export type SignedIn = { firstName: string | null };

export type AccountSheetProps = {
  onDone: (signedIn: SignedIn | null) => void;
  skipLabel: string;
};
