import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { NextResponse } from "next/server";
import { demoListing } from "@/lib/demo";
import { GenerateRequestSchema, ListingSchema, type GenerateRequest } from "@/lib/schema";

export const runtime = "nodejs";

const MODEL = "claude-opus-5-5";

// Simple per-IP guard so a public demo can't run up your API bill.
// In-memory only: resets on restart and is per server instance.
const HOURLY_LIMIT = 30;
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > HOURLY_LIMIT;
}

const SYSTEM = `You are an expert e-commerce copywriter who writes product listings that rank in search and convert browsers into buyers.
Rules:
- Write only from the facts the seller gives. Never invent specifications, certifications, materials, dimensions, awards or reviews.
- Lead with benefits, back them with the seller's features.
- Follow the conventions of the target marketplace (title length, tone, keyword placement).
- Each description variant must take a clearly different angle (for example: problem/solution, lifestyle, feature-led).
- Plain text only: no markdown, no emojis unless the tone is Playful.`;

function buildPrompt(r: GenerateRequest): string {
  return [
    `Marketplace: ${r.platform}`,
    `Tone: ${r.tone}`,
    `Product name: ${r.productName}`,
    `Seller's product details:\n${r.details}`,
    r.audience && `Target customer: ${r.audience}`,
    r.brandVoice && `Brand voice guidelines (follow these):\n${r.brandVoice}`,
    `Write exactly ${r.variants} description variant${r.variants > 1 ? "s" : ""}.`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export async function POST(req: Request) {
  const parsed = GenerateRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please fill in the product name and details." }, { status: 400 });
  }
  const input = parsed.data;

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ listing: demoListing(input), demo: true });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  }

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      // If the model declines, the API retries on a fallback model in the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(ListingSchema) },
      system: SYSTEM,
      messages: [{ role: "user", content: buildPrompt(input) }],
    });

    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return NextResponse.json(
        { error: "We couldn't write this listing. Try rewording the product details." },
        { status: 422 },
      );
    }
    const listing = response.parsed_output;
    listing.descriptions = listing.descriptions.slice(0, input.variants);
    return NextResponse.json({ listing, demo: false });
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
