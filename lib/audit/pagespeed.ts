import type { Screenshots } from "./types";

// Google PageSpeed Insights. Free, but needs PAGESPEED_API_KEY in production:
// the keyless shared quota is almost always used up.
export interface PageSpeedData {
  mobileScore?: number;
  desktopScore?: number;
  lcpSeconds?: number;
  screenshots: Screenshots;
}

type Strategy = "mobile" | "desktop";

interface PsiResponse {
  lighthouseResult?: {
    categories?: { performance?: { score?: number | null } };
    audits?: Record<string, { numericValue?: number; details?: { data?: string } }>;
  };
}

async function run(url: string, strategy: Strategy, key: string): Promise<PsiResponse | null> {
  const api = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  api.searchParams.set("url", url);
  api.searchParams.set("strategy", strategy);
  api.searchParams.set("category", "performance");
  api.searchParams.set("key", key);
  try {
    const res = await fetch(api, { signal: AbortSignal.timeout(45000) });
    if (!res.ok) return null;
    return (await res.json()) as PsiResponse;
  } catch {
    return null;
  }
}

export async function pageSpeed(url: string): Promise<PageSpeedData | null> {
  const key = process.env.PAGESPEED_API_KEY;
  if (!key) return null;
  const [m, d] = await Promise.all([run(url, "mobile", key), run(url, "desktop", key)]);
  if (!m && !d) return null;
  const score = (r: PsiResponse | null) => {
    const s = r?.lighthouseResult?.categories?.performance?.score;
    return typeof s === "number" ? Math.round(s * 100) : undefined;
  };
  const lcp = m?.lighthouseResult?.audits?.["largest-contentful-paint"]?.numericValue;
  return {
    mobileScore: score(m),
    desktopScore: score(d),
    lcpSeconds: typeof lcp === "number" ? Math.round(lcp / 100) / 10 : undefined,
    screenshots: {
      mobile: m?.lighthouseResult?.audits?.["final-screenshot"]?.details?.data,
      desktop: d?.lighthouseResult?.audits?.["final-screenshot"]?.details?.data,
    },
  };
}
