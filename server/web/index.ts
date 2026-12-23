// The site's Cloudflare Worker (the root wrangler.jsonc; the API is
// another, server/worker). Every page is a file of the web export and is
// served without it, but a shared challenge (/duel): what WhatsApp and the
// like show under a link is read from the page's head, the same file for
// every link, so the landing to beat and who sent it are written in here
// (21 Dec 2026, the user: the invite loop). The words are previewOf's, the
// tags app/+html.tsx's, the picture public/share-card.jpg.
import { decodeInvite, previewOf, senderName } from "../../components/community/invite";

type Preview = { title: string; description: string };
export type Env = { ASSETS: { fetch(request: Request): Promise<Response> } };

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ENTITIES[c]);

export function withPreview(html: string, p: Preview): string {
  const title = escape(p.title);
  const description = escape(p.description);
  // Functions, as a "$" in a replacement's text would mean something.
  const meta = (page: string, name: string, value: string) =>
    page.replace(new RegExp(`(<meta (?:name|property)="${name}" content=")[^"]*`), (_, tag: string) => tag + value);
  return [["og:title", title], ["og:description", description], ["description", description]].reduce(
    (page, [name, value]) => meta(page, name, value),
    html.replace(/<title>[^<]*/, () => "<title>" + title)
  );
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const invite = url.pathname === "/duel" ? decodeInvite(url.searchParams.get("flight")) : null;
    if (!invite) return env.ASSETS.fetch(request);
    // The whole page, not "unchanged": what the browser kept is another link's.
    const headers = new Headers(request.headers);
    headers.delete("if-none-match");
    headers.delete("if-modified-since");
    const page = await env.ASSETS.fetch(new Request(request, { headers }));
    if (page.status !== 200) return page;
    const answer = new Response(withPreview(await page.text(), previewOf(invite, senderName(url.searchParams.get("from")))), page);
    answer.headers.delete("etag");
    answer.headers.delete("content-length");
    return answer;
  },
};
