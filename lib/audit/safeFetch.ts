import { lookup } from "node:dns/promises";
import net from "node:net";

// Refuse to fetch private/internal addresses so the audit endpoint can't be
// used to probe the server's own network (SSRF).
function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 10 || a === 127 || a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    );
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith("::ffff:")) return isPrivateIp(v6.slice(7));
  return v6 === "::1" || v6 === "::" || v6.startsWith("fc") || v6.startsWith("fd") || v6.startsWith("fe80");
}

export class FetchBlockedError extends Error {}

export async function assertPublicUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new FetchBlockedError("That doesn't look like a valid website address.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new FetchBlockedError("Only http and https websites can be checked.");
  }
  if (url.username || url.password) throw new FetchBlockedError("URLs with logins aren't supported.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new FetchBlockedError("That address isn't a public website.");
  }
  const addrs = net.isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => []);
  if (addrs.length === 0) throw new FetchBlockedError("We couldn't find that website. Check the address.");
  if (addrs.some((a) => isPrivateIp(a.address))) throw new FetchBlockedError("That address isn't a public website.");
  return url;
}

const UA = "Mozilla/5.0 (compatible; PitchShotAudit/1.0; +https://pitchshot.app)";

export interface FetchedPage {
  finalUrl: string;
  status: number;
  html: string;
  seconds: number;
}

/** Fetch a page, following up to 5 redirects and re-checking each hop. */
export async function safeFetchPage(raw: string, timeoutMs = 12000, maxBytes = 3_000_000): Promise<FetchedPage> {
  let current = (await assertPublicUrl(raw)).toString();
  const started = Date.now();
  for (let hop = 0; hop < 6; hop++) {
    const res = await fetch(current, {
      redirect: "manual",
      headers: { "user-agent": UA, accept: "text/html,*/*" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      current = (await assertPublicUrl(new URL(res.headers.get("location")!, current).toString())).toString();
      continue;
    }
    const reader = res.body?.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    if (reader) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > maxBytes) {
          await reader.cancel();
          break;
        }
        chunks.push(value);
      }
    }
    const html = Buffer.concat(chunks).toString("utf8");
    return { finalUrl: current, status: res.status, html, seconds: (Date.now() - started) / 1000 };
  }
  throw new FetchBlockedError("That website redirects too many times.");
}

/** Lightweight status check for link testing. Returns HTTP status or 0 on network failure. */
export async function linkStatus(raw: string): Promise<number> {
  try {
    await assertPublicUrl(raw);
    const opts = { headers: { "user-agent": UA }, signal: AbortSignal.timeout(6000), redirect: "manual" as const };
    let res = await fetch(raw, { ...opts, method: "HEAD" });
    if (res.status === 405 || res.status === 403 || res.status === 501) res = await fetch(raw, { ...opts, method: "GET" });
    res.body?.cancel().catch(() => {});
    // A redirect counts as working; we don't follow it so it can't point us inward.
    return res.status >= 300 && res.status < 400 ? 200 : res.status;
  } catch (e) {
    if (e instanceof FetchBlockedError) return -1;
    return 0;
  }
}
