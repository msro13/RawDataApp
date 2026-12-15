// Our server's account endpoints (server/auth/handlers.ts), called with
// Clerk's short-lived session token.
import { Platform } from "react-native";
import * as Application from "expo-application";

import { API_URL } from "./config";

type GetToken = () => Promise<string | null>;

async function call(method: string, path: string, getToken: GetToken, body?: unknown): Promise<Response> {
  if (!API_URL) throw new Error("The server is not configured");
  const token = await getToken();
  if (!token) throw new Error("Not signed in");
  return fetch(`${API_URL}${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

// The iPhone's ID for this app's vendor: the server links this device's
// anonymous results to the account. Android sends none (its devices table
// is the iPhone's and iPad's, server/auth/handlers.ts, and the privacy
// policy names only Apple's identifier).
async function deviceId(): Promise<string | null> {
  if (Platform.OS !== "ios") return null;
  return Application.getIosIdForVendorAsync().catch(() => null);
}

// Makes the account the first time and links this device. Best effort: a
// failure leaves the sign-in as it is, and the next sign-in tries again.
export async function linkAccount(getToken: GetToken): Promise<void> {
  if (!API_URL) return;
  try {
    await call("POST", "/api/account/link", getToken, { deviceId: await deviceId() });
  } catch {
    // offline, or the server is down
  }
}

export async function deleteAccountOnServer(getToken: GetToken): Promise<void> {
  const res = await call("DELETE", "/api/account", getToken);
  if (!res.ok) throw new Error("The account could not be deleted. Try again in a moment.");
}
