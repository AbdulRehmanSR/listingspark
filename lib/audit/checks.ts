import * as cheerio from "cheerio";
import { linkStatus } from "./safeFetch";
import type { Finding, Pass } from "./types";

type $ = cheerio.CheerioAPI;

export interface PageFacts {
  businessName: string;
  platform?: string;
  pageSummary: string;
}

export function extractFacts($: $, finalUrl: string): PageFacts {
  const host = new URL(finalUrl).hostname.replace(/^www\./, "");
  const ogName = $('meta[property="og:site_name"]').attr("content")?.trim();
  const title = $("title").first().text().trim();
  const fromTitle = title.split(/\s[|\-–—:]\s/)[0]?.trim();
  const businessName = ogName || (fromTitle && fromTitle.length <= 60 ? fromTitle : "") || host;

  const html = $.html();
  let platform: string | undefined;
  if (/wp-content|wp-includes/i.test(html)) platform = "WordPress";
  else if (/cdn\.shopify\.com|Shopify\.theme/i.test(html)) platform = "Shopify";
  else if (/static\.wixstatic\.com|wix\.com/i.test(html)) platform = "Wix";
  else if (/squarespace/i.test(html)) platform = "Squarespace";
  else if (/webflow/i.test(html)) platform = "Webflow";
  else if (/__next|_next\/static/i.test(html)) platform = "Next.js";

  const clone = cheerio.load(html);
  clone("script, style, noscript, svg, iframe").remove();
  const pageSummary = clone("body").text().replace(/\s+/g, " ").trim().slice(0, 3000);
  return { businessName, platform, pageSummary };
}

async function exists(url: string): Promise<boolean> {
  const s = await linkStatus(url);
  return s >= 200 && s < 400;
}

export async function runChecks($: $, finalUrl: string): Promise<{ findings: Finding[]; passes: Pass[] }> {
  const findings: Finding[] = [];
  const passes: Pass[] = [];
  const pass = (id: string, title: string) => passes.push({ id, title });
  const url = new URL(finalUrl);
  const html = $.html();
  const bodyText = $("body").text().replace(/\s+/g, " ");

  // 1. HTTPS
  if (url.protocol !== "https:") {
    findings.push({
      id: "https", severity: "high",
      title: "The site isn't secure (no HTTPS)",
      evidence: `The site loads over plain http://${url.hostname}.`,
      impact: "Chrome labels it 'Not secure', which scares visitors away, and Google ranks it lower.",
      fix: "Install a free SSL certificate and redirect all traffic to https.",
    });
  } else pass("https", "Secure HTTPS connection");

  // 2. Mobile viewport
  if (!$('meta[name="viewport"]').length) {
    findings.push({
      id: "mobile", severity: "high",
      title: "Not set up for mobile phones",
      evidence: "The page has no mobile viewport tag, so phones show a shrunken desktop page.",
      impact: "Most local searches happen on phones. Visitors who have to pinch and zoom usually leave.",
      fix: "Make the layout responsive so it adapts to every screen size.",
    });
  } else pass("mobile", "Mobile viewport configured");

  // 3. Title tag
  const title = $("title").first().text().trim();
  if (!title) {
    findings.push({
      id: "title", severity: "high",
      title: "Missing page title for Google",
      evidence: "The homepage has no <title> tag.",
      impact: "Google has nothing to show as the headline in search results, so fewer people click.",
      fix: "Write a keyword-rich title that names the service and the area.",
    });
  } else if (title.length > 65 || title.length < 15) {
    findings.push({
      id: "title", severity: "medium",
      title: title.length > 65 ? "Google title is too long and gets cut off" : "Google title is too short",
      evidence: `Current title (${title.length} characters): "${title.slice(0, 90)}"`,
      impact: "A weak or truncated headline in Google loses clicks to competitors listed next to you.",
      fix: "Rewrite the title to 50–60 characters with the main service and location.",
    });
  } else pass("title", "Good page title length");

  // 4. Meta description
  const desc = $('meta[name="description"]').attr("content")?.trim() ?? "";
  if (!desc) {
    findings.push({
      id: "meta-description", severity: "medium",
      title: "No description in Google search results",
      evidence: "The homepage has no meta description.",
      impact: "Google picks random text from the page for the search snippet, which rarely persuades anyone to click.",
      fix: "Write a 140–155 character description with a clear reason to choose this business.",
    });
  } else pass("meta-description", "Meta description present");

  // 5. H1
  const h1s = $("h1");
  if (h1s.length === 0) {
    findings.push({
      id: "h1", severity: "medium",
      title: "No main headline on the homepage",
      evidence: "The page has no <h1> heading.",
      impact: "Visitors and Google can't instantly tell what the business does.",
      fix: "Add one clear headline stating the service and who it's for.",
    });
  } else if (h1s.length > 1) {
    findings.push({
      id: "h1", severity: "low",
      title: "Multiple competing main headlines",
      evidence: `The page has ${h1s.length} <h1> headings.`,
      impact: "Splits the page's focus for Google and makes the main message less clear.",
      fix: "Keep one main headline and turn the others into subheadings.",
    });
  } else pass("h1", "One clear main headline");

  // 6. Image alt text
  const imgs = $("img");
  const noAlt = imgs.filter((_, el) => !($(el).attr("alt") ?? "").trim()).length;
  if (imgs.length > 0 && noAlt / imgs.length > 0.3) {
    findings.push({
      id: "alt", severity: noAlt > 10 ? "medium" : "low",
      title: "Images are invisible to Google",
      evidence: `${noAlt} of ${imgs.length} images have no alt text.`,
      impact: "The business misses out on Google Images traffic, and the site is harder to use for visually impaired visitors.",
      fix: "Add short descriptive alt text to every image.",
    });
  } else if (imgs.length > 0) pass("alt", "Images have alt text");

  // 7. Contact options / call to action
  const hasTel = $('a[href^="tel:"]').length > 0;
  const hasMail = $('a[href^="mailto:"]').length > 0;
  // Search boxes are forms too, so only count forms that collect contact details.
  const hasForm = $("form").filter((_, el) => $(el).find('textarea, input[type="email"], input[type="tel"]').length > 0).length > 0;
  const ctaWords = /\b(book|call now|get a quote|free quote|contact us|schedule|order now|request|enquire|get started)\b/i;
  const hasCta = $("a, button").filter((_, el) => ctaWords.test($(el).text())).length > 0;
  if (!hasTel && !hasForm) {
    findings.push({
      id: "contact", severity: "high",
      title: "Hard for visitors to get in touch",
      evidence: `No tap-to-call phone link and no contact form on the homepage${hasMail ? " (only an email link)" : ""}.`,
      impact: "Ready-to-buy visitors leave when contacting you takes more than one tap. This loses leads directly.",
      fix: "Add a tap-to-call button and a short enquiry form above the fold.",
    });
  } else pass("contact", "Easy ways to get in touch");
  if (!hasCta) {
    findings.push({
      id: "cta", severity: "medium",
      title: "No clear call to action",
      evidence: "No button like 'Book now', 'Get a quote' or 'Call now' was found on the homepage.",
      impact: "Visitors aren't told what to do next, so many browse and leave without enquiring.",
      fix: "Add a bold, repeated call-to-action button (e.g. 'Get a free quote').",
    });
  } else pass("cta", "Clear call-to-action buttons");

  // 8. Social proof
  const proof = /(testimonial|reviews?\b|rated|★|stars?\b|trustpilot|google reviews|what our (clients|customers) say)/i;
  if (!proof.test(bodyText)) {
    findings.push({
      id: "reviews", severity: "medium",
      title: "No reviews or testimonials shown",
      evidence: "No reviews, ratings or testimonials were found on the homepage.",
      impact: "Most people check reviews before buying. Without visible proof, visitors trust competitors who show them.",
      fix: "Show the best Google reviews and star rating on the homepage.",
    });
  } else pass("reviews", "Shows reviews or testimonials");

  // 9. Analytics
  const analytics = /(googletagmanager\.com|google-analytics\.com|gtag\(|fbq\(|plausible\.io|clarity\.ms|hotjar|segment\.com|posthog)/i;
  if (!analytics.test(html)) {
    findings.push({
      id: "analytics", severity: "medium",
      title: "No visitor tracking installed",
      evidence: "No Google Analytics, Tag Manager, Meta Pixel or similar tracking was detected.",
      impact: "The owner can't see how many visitors arrive, where they come from, or what makes them enquire, so marketing is guesswork.",
      fix: "Install Google Analytics 4 with enquiry tracking and a simple monthly report.",
    });
  } else pass("analytics", "Analytics installed");

  // 10. Social sharing tags
  if (!$('meta[property="og:image"]').length || !$('meta[property="og:title"]').length) {
    findings.push({
      id: "og", severity: "low",
      title: "Looks broken when shared on social media",
      evidence: "Missing Open Graph tags (og:title / og:image).",
      impact: "Links shared on Facebook, WhatsApp or LinkedIn show no image, so fewer people click them.",
      fix: "Add share tags with a branded preview image.",
    });
  } else pass("og", "Social sharing previews set up");

  // 11. Outdated copyright year
  const year = new Date().getFullYear();
  const yearMatch = bodyText.match(/(?:©|&copy;|copyright)\s*(?:\d{4}\s*[-–]\s*)?(\d{4})/i);
  if (yearMatch && Number(yearMatch[1]) < year - 1) {
    findings.push({
      id: "copyright", severity: "low",
      title: "Website looks out of date",
      evidence: `The footer says © ${yearMatch[1]}.`,
      impact: "An old year makes visitors wonder whether the business is still operating.",
      fix: "Update the footer to show the current year automatically.",
    });
  }

  // 12. Structured data
  if (!$('script[type="application/ld+json"]').length) {
    findings.push({
      id: "schema", severity: "low",
      title: "Missing business details for Google",
      evidence: "No structured data (schema.org) was found.",
      impact: "Google can't reliably show opening hours, ratings or the address straight in search results.",
      fix: "Add LocalBusiness structured data with address, hours and reviews.",
    });
  } else pass("schema", "Structured data present");

  // 13. Favicon
  if (!$('link[rel~="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]').length) {
    findings.push({
      id: "favicon", severity: "low",
      title: "No browser tab icon",
      evidence: "No favicon is declared.",
      impact: "A small detail, but it makes the business look less professional in browser tabs and bookmarks.",
      fix: "Add a favicon from the business logo.",
    });
  }

  // 14. Sitemap + broken links (network checks run in parallel)
  const origin = url.origin;
  const links = Array.from(
    new Set(
      $("a[href]")
        .map((_, el) => $(el).attr("href") ?? "")
        .get()
        .filter((h) => h && !h.startsWith("#") && !/^(mailto|tel|javascript|sms|whatsapp):/i.test(h))
        .map((h) => {
          try {
            const u = new URL(h, finalUrl);
            u.hash = "";
            return u.toString();
          } catch {
            return "";
          }
        })
        .filter((h) => h.startsWith("http") && h !== finalUrl),
    ),
  );
  const internal = links.filter((l) => l.startsWith(origin)).slice(0, 15);
  const external = links.filter((l) => !l.startsWith(origin)).slice(0, 5);
  const [sitemapOk, statuses] = await Promise.all([
    exists(`${origin}/sitemap.xml`).then(async (ok) => ok || exists(`${origin}/sitemap_index.xml`)),
    Promise.all([...internal, ...external].map(async (l) => ({ l, s: await linkStatus(l) }))),
  ]);
  if (!sitemapOk) {
    findings.push({
      id: "sitemap", severity: "low",
      title: "No sitemap for Google",
      evidence: `${origin}/sitemap.xml was not found.`,
      impact: "Google may be slow to find new or updated pages.",
      fix: "Generate a sitemap and submit it in Google Search Console.",
    });
  } else pass("sitemap", "Sitemap found");
  // Big sites (LinkedIn, Instagram…) block bots with 401/403/429/999, so for
  // outside links only count real "not found / server error" responses.
  const broken = statuses.filter((x) =>
    x.l.startsWith(origin) ? x.s >= 400 || x.s === 0 : x.s === 404 || x.s === 410 || (x.s >= 500 && x.s < 600),
  );
  if (broken.length) {
    findings.push({
      id: "broken-links", severity: broken.some((b) => b.l.startsWith(origin)) ? "high" : "medium",
      title: `${broken.length} broken link${broken.length > 1 ? "s" : ""} on the homepage`,
      evidence: broken
        .slice(0, 4)
        .map((b) => `${b.l.replace(/^https?:\/\//, "")} (${b.s || "no response"})`)
        .join("; "),
      impact: "Visitors who hit an error page lose trust and leave, and Google sees the site as poorly maintained.",
      fix: "Fix or redirect every broken link and set up monitoring.",
    });
  } else if (statuses.length) pass("broken-links", `${statuses.length} links checked, none broken`);

  return { findings, passes };
}
