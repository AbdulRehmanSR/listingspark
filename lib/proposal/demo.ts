import type { AuditResult } from "../audit/types";
import type { Agency, Proposal } from "./schema";

// Template proposal used when no ANTHROPIC_API_KEY is set. Built only from the
// real audit findings, so it is accurate, just less tailored than the AI version.
export function demoProposal(audit: AuditResult, agency: Agency): Proposal {
  const top = audit.findings.slice(0, 7);
  const name = audit.businessName;
  const who = agency.yourName || agency.agencyName;
  const n = top.length;
  return {
    headline: n ? `${n} thing${n > 1 ? "s" : ""} costing ${name} customers` : `How ${name} can win even more customers online`,
    summary: `We reviewed ${audit.url.replace(/^https?:\/\//, "").replace(/\/$/, "")} and found ${audit.findings.length} issue${audit.findings.length === 1 ? "" : "s"} that make it harder for visitors to find you, trust you and get in touch. Your website health score today is ${audit.score}/100. The good news: every one of these is fixable, most within a couple of weeks.`,
    issues: top.map((f) => ({ findingId: f.id, headline: f.title, whyItMatters: f.impact, fix: f.fix })),
    opportunity: `Fixing these turns more of the visitors you already get into enquiries, without spending more on ads. It also helps ${name} show up higher when local customers search on Google.`,
    packages: [
      {
        name: "Quick Wins",
        description: "Fix the highest-impact problems fast.",
        includes: top.filter((f) => f.severity === "high").concat(top.filter((f) => f.severity !== "high")).slice(0, 3).map((f) => f.fix),
      },
      {
        name: "Complete Growth",
        description: "Fix everything in this report and set up tracking so you can see the results.",
        includes: [...top.map((f) => f.fix).slice(0, 5), "Monthly report showing visitors and enquiries"],
      },
    ],
    timeline: [
      { when: "Day 1", what: "Kick-off call and access to the website" },
      { when: "Week 1", what: "Fix the high-priority issues" },
      { when: "Week 2", what: "SEO, trust and tracking improvements" },
      { when: "Week 3", what: "Review results together" },
    ],
    email: {
      subject: `Quick question about ${name}'s website`,
      body: `Hi,\n\nI took a look at ${name}'s website and noticed a few things that are probably costing you enquiries${top[0] ? `, for example: ${top[0].title.toLowerCase()}` : ""}.\n\nI put together a short free report (score: ${audit.score}/100) showing exactly what to fix. Want me to send it over?\n\nBest,\n${who}${agency.contact ? `\n${agency.contact}` : ""}\n\n(Demo mode: add an ANTHROPIC_API_KEY for AI-tailored emails.)`,
    },
    followUp: {
      subject: `Re: ${name}'s website`,
      body: `Hi, just following up on my note about your website. Happy to walk you through the report in a quick 10-minute call. Would this week work?\n\n${who}`,
    },
  };
}
