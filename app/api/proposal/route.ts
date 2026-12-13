import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { AuditResult } from "@/lib/audit/types";
import { demoProposal } from "@/lib/proposal/demo";
import { AgencySchema, ProposalSchema, type Agency } from "@/lib/proposal/schema";
import { rateLimited } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "claude-opus-5-5";

const FindingIn = z.object({
  id: z.string().max(40),
  severity: z.enum(["high", "medium", "low"]),
  title: z.string().max(200),
  evidence: z.string().max(600),
  impact: z.string().max(400),
  fix: z.string().max(300),
});
const AuditIn = z.object({
  url: z.string().max(500),
  businessName: z.string().max(120),
  platform: z.string().max(40).optional(),
  score: z.number().min(0).max(100),
  findings: z.array(FindingIn).max(25),
  passes: z.array(z.object({ id: z.string().max(40), title: z.string().max(200) })).max(25),
  pageSummary: z.string().max(3000),
});
const Body = z.object({ audit: AuditIn, agency: AgencySchema });

const SYSTEM = `You write website improvement proposals that freelancers and agencies send to small-business owners to win them as clients.
Rules:
- Base every problem ONLY on the audit findings provided. Never invent problems, statistics, rankings, traffic numbers, revenue figures or guarantees.
- Each issue must reference the id of the finding it is based on.
- Write to the business owner in plain, friendly English. No jargon without a one-line explanation.
- Tailor "why it matters" to this specific business and its customers, using the page text to understand what they do.
- Be confident but honest; never insult the owner or their current website.
- Packages describe scope only. Never state prices.
- The cold email is short, personal, leads with one concrete finding, and asks a low-pressure question. Sign it with the sender's name.`;

function prompt(audit: z.infer<typeof AuditIn>, agency: Agency): string {
  return JSON.stringify(
    {
      sender: { agency: agency.agencyName, name: agency.yourName || agency.agencyName, services: agency.services, contact: agency.contact },
      prospect: {
        business: audit.businessName,
        website: audit.url,
        platform: audit.platform,
        healthScore: audit.score,
        whatTheSiteSays: audit.pageSummary.slice(0, 2500),
      },
      findings: audit.findings,
      alreadyGood: audit.passes.map((p) => p.title),
    },
    null,
    2,
  );
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Missing audit or agency details." }, { status: 400 });
  const { audit, agency } = parsed.data;

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ proposal: demoProposal(audit as AuditResult, agency), demo: true });
  }
  if (rateLimited(req, "proposal", 20)) {
    return NextResponse.json({ error: "Too many proposals. Please try again later." }, { status: 429 });
  }

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      // If the model declines, the API retries on a fallback model in the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(ProposalSchema) },
      system: SYSTEM,
      messages: [{ role: "user", content: `Write the proposal from this audit data:\n\n${prompt(audit, agency)}` }],
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return NextResponse.json({ error: "We couldn't write this proposal. Please try again." }, { status: 422 });
    }
    const proposal = response.parsed_output;
    const known = new Set(audit.findings.map((f) => f.id));
    proposal.issues = proposal.issues.filter((i) => known.has(i.findingId)).slice(0, 7);
    return NextResponse.json({ proposal, demo: false });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "We're busy right now. Please retry in a minute." }, { status: 503 });
    }
    if (err instanceof Anthropic.AuthenticationError) {
      console.error("Anthropic API key is invalid");
      return NextResponse.json({ error: "Service is misconfigured." }, { status: 500 });
    }
    console.error(err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
