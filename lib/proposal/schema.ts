import { z } from "zod";

export const AgencySchema = z.object({
  agencyName: z.string().trim().min(1).max(80),
  yourName: z.string().trim().max(80).optional().default(""),
  services: z.string().trim().max(600).optional().default(""),
  priceFrom: z.string().trim().max(20).optional().default(""), // e.g. "$1,500"
  contact: z.string().trim().max(160).optional().default(""),
});
export type Agency = z.infer<typeof AgencySchema>;

export const ProposalSchema = z.object({
  headline: z.string().describe("Bold proposal title naming the business, e.g. '7 things costing Smith Plumbing customers'"),
  summary: z.string().describe("2-3 sentence executive summary written to the business owner"),
  issues: z
    .array(
      z.object({
        findingId: z.string().describe("id of the audit finding this is based on"),
        headline: z.string(),
        whyItMatters: z.string().describe("1-2 sentences tailored to this business and its customers"),
        fix: z.string().describe("What the agency will do, 1 sentence"),
      }),
    )
    .describe("The most important problems, highest impact first, max 7"),
  opportunity: z.string().describe("2 sentences on what fixing these means for the business, no invented numbers"),
  packages: z
    .array(z.object({ name: z.string(), description: z.string(), includes: z.array(z.string()) }))
    .describe("Exactly 2 packages: a focused quick-fix package and a complete package"),
  timeline: z.array(z.object({ when: z.string(), what: z.string() })).describe("3-4 steps, e.g. 'Week 1'"),
  email: z.object({ subject: z.string(), body: z.string() }).describe("Short cold email to the owner, under 130 words"),
  followUp: z.object({ subject: z.string(), body: z.string() }).describe("Polite follow-up for 3 days later, under 80 words"),
});
export type Proposal = z.infer<typeof ProposalSchema>;
