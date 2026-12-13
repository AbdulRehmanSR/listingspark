import { NextResponse } from "next/server";
import { z } from "zod";
import { auditSite } from "@/lib/audit/run";
import { FetchBlockedError } from "@/lib/audit/safeFetch";
import { rateLimited } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({ url: z.string().trim().min(3).max(500) });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a website address." }, { status: 400 });
  if (rateLimited(req, "audit", 40)) {
    return NextResponse.json({ error: "Too many checks. Please try again in a while." }, { status: 429 });
  }
  try {
    const audit = await auditSite(parsed.data.url);
    return NextResponse.json({ audit });
  } catch (err) {
    if (err instanceof FetchBlockedError) return NextResponse.json({ error: err.message }, { status: 400 });
    if (err instanceof Error && /HTTP \d+/.test(err.message)) return NextResponse.json({ error: err.message }, { status: 422 });
    console.error(err);
    const timeout = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return NextResponse.json(
      { error: timeout ? "That website took too long to respond." : "We couldn't reach that website. Check the address and try again." },
      { status: 422 },
    );
  }
}
