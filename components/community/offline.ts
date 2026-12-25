// Our server could not be reached, as against its having said no.
export class Offline extends Error {}

const TOKEN_MS = 8000;

// The account's token for a request, or Offline: without a connection Clerk
// goes on trying for minutes (its getToken retries, and waits for an account
// that never loads).
export function freshToken(getToken: () => Promise<string | null>, message = "No connection. Try again.", ms = TOKEN_MS): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const fail = () => reject(new Offline(message));
    const late = setTimeout(fail, ms);
    getToken().then(resolve, fail).finally(() => clearTimeout(late));
  });
}
