import * as cheerio from "cheerio";
import { extractFacts, runChecks } from "./checks";
import { pageSpeed } from "./pagespeed";
import { assertPublicUrl, safeFetchPage } from "./safeFetch";
import type { AuditResult, Finding, SpeedResult } from "./types";

const WEIGHT = { high: 14, medium: 7, low: 3 } as const;
const ORDER = { high: 0, medium: 1, low: 2 } as const;

export function normaliseUrl(input: string): string {
  const t = input.trim();
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

export async function auditSite(input: string): Promise<AuditResult> {
  const startUrl = (await assertPublicUrl(normaliseUrl(input))).toString();
  // Start PageSpeed straight away: it is the slowest part.
  const psiPromise = pageSpeed(startUrl);
  const page = await safeFetchPage(startUrl);
  if (page.status >= 400) {
    throw new Error(`The website returned an error (HTTP ${page.status}), so it couldn't be checked.`);
  }
  const $ = cheerio.load(page.html);
  const facts = extractFacts($, page.finalUrl);
  const [{ findings, passes }, psi] = await Promise.all([runChecks($, page.finalUrl), psiPromise]);

  const speed: SpeedResult = {
    source: psi ? "pagespeed" : "timing",
    mobileScore: psi?.mobileScore,
    desktopScore: psi?.desktopScore,
    lcpSeconds: psi?.lcpSeconds,
    responseSeconds: Math.round(page.seconds * 10) / 10,
  };

  const speedFinding = speedToFinding(speed);
  if (speedFinding) findings.unshift(speedFinding);
  else passes.unshift({ id: "speed", title: speed.mobileScore !== undefined ? `Fast on mobile (${speed.mobileScore}/100)` : "Server responds quickly" });

  findings.sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);
  const penalty = findings.reduce((sum, f) => sum + WEIGHT[f.severity], 0);
  const score = Math.max(5, Math.min(100, 100 - penalty));

  return {
    url: page.finalUrl,
    businessName: facts.businessName,
    platform: facts.platform,
    score,
    findings,
    passes,
    speed,
    screenshots: psi?.screenshots ?? {},
    pageSummary: facts.pageSummary,
    checkedAt: new Date().toISOString(),
  };
}

function speedToFinding(s: SpeedResult): Finding | null {
  if (s.mobileScore !== undefined) {
    if (s.mobileScore >= 70) return null;
    const lcp = s.lcpSeconds ? ` The main content takes ${s.lcpSeconds}s to appear on a phone.` : "";
    return {
      id: "speed",
      severity: s.mobileScore < 50 ? "high" : "medium",
      title: "Slow to load on mobile",
      evidence: `Google PageSpeed mobile score: ${s.mobileScore}/100.${lcp}`,
      impact: "Many visitors give up if a page takes more than about 3 seconds to load, and Google ranks slow sites lower.",
      fix: "Compress images, remove unused scripts and enable caching to make the site load fast on phones.",
    };
  }
  if (s.responseSeconds < 1.5) return null;
  return {
    id: "speed",
    severity: s.responseSeconds > 3 ? "high" : "medium",
    title: "The server is slow to respond",
    evidence: `The homepage took ${s.responseSeconds}s just to download, before any images or scripts.`,
    impact: "Many visitors give up if a page takes more than about 3 seconds to load, and Google ranks slow sites lower.",
    fix: "Move to faster hosting, add caching and optimise the page so it loads in under 2 seconds.",
  };
}
