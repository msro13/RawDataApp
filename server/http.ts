// What every endpoint shares: JSON responses, the request's JSON body, and
// its fields checked (server/auth, server/ranking, server/interview).
export const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...headers },
  });
export const failure = (status: number, code: string, message: string) => json(status, { error: code, message });

export class BadRequest extends Error {}

const MAX_BODY = 16 * 1024;

export function text(v: unknown, field: string, max: number, required: true): string;
export function text(v: unknown, field: string, max: number, required?: false): string | null;
export function text(v: unknown, field: string, max: number, required = false): string | null {
  if (v === undefined || v === null || v === "") {
    if (required) throw new BadRequest(`${field} is required`);
    return null;
  }
  if (typeof v !== "string" || v.length > max) throw new BadRequest(`${field} must be text of at most ${max} characters`);
  return v.trim() || null;
}

// `max`: the largest body taken, in characters (an interview's transcript
// is longer than the rest's requests).
export async function readJson(request: Request, max = MAX_BODY): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (raw.length > max) throw new BadRequest("The request is too large");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    throw new BadRequest("The request is not JSON");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new BadRequest("The request must be a JSON object");
  return body as Record<string, unknown>;
}
