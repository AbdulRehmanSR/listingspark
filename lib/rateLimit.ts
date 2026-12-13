// Simple per-IP limiter. In-memory, so it resets on restart and isn't shared
// between server instances: a speed bump, not real protection. Set a spend
// limit on your Anthropic account as well.
const buckets = new Map<string, number[]>();

export function rateLimited(req: Request, name: string, perHour: number): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${name}:${ip}`;
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter((t) => now - t < 3_600_000);
  recent.push(now);
  buckets.set(key, recent);
  return recent.length > perHour;
}
