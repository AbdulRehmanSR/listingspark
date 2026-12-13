import type { GenerateRequest, Listing } from "./schema";

// Used when no ANTHROPIC_API_KEY is configured, so the whole product can be
// tried end to end without any accounts. The output is templated, not AI.
export function demoListing(req: GenerateRequest): Listing {
  const name = req.productName;
  const facts = req.details
    .split(/[\n,.;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2)
    .slice(0, 6);
  const audience = req.audience || "everyday shoppers";
  const openers = [
    `Meet the ${name}: made for ${audience} who want something that simply works.`,
    `Looking for a better ${name.toLowerCase()}? This one was designed with ${audience} in mind.`,
    `The ${name} brings together everything ${audience} asked for, in one thoughtful package.`,
  ];
  const factLine = facts.length ? `Highlights include ${facts.join(", ").toLowerCase()}.` : "";
  const descriptions = openers.slice(0, req.variants).map(
    (o) =>
      `${o}\n\n${factLine} Every detail is chosen to make daily use easier and more enjoyable.\n\n` +
      `Order today and see why customers keep coming back. (Demo mode: add an ANTHROPIC_API_KEY for real AI copy.)`,
  );
  const words = `${name} ${req.details}`
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3);
  const tags = Array.from(new Set(words)).slice(0, 10);
  return {
    title: `${name} | ${facts[0] ?? "Premium Quality"} | ${req.platform} Best Seller`.slice(0, 140),
    descriptions,
    bullets: (facts.length ? facts : ["Premium quality", "Built to last", "Great value"]).map(
      (f) => `${f.charAt(0).toUpperCase()}${f.slice(1)}: designed to make life easier for ${audience}.`,
    ),
    metaDescription: `Shop the ${name}. ${factLine}`.slice(0, 155),
    tags,
  };
}
