# ListingSpark

AI product descriptions for online sellers. Paste rough product notes and get an SEO title, description variants, bullet points, a meta description and tags for Shopify, Amazon, Etsy or eBay.

**Status: working demo.** The generator, the free/Pro plans and the usage limits all work. Checkout is **mocked**, so no money is taken yet. See [Going live](#going-live).

## Run it

```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY for real AI copy
npm run dev                  # http://localhost:3000
```

Without `ANTHROPIC_API_KEY` the app runs in **demo mode** and returns templated sample copy, so you can click through everything at no cost. To get a key, create one under Settings → API keys at https://platform.claude.com.

## What's inside

| Path | What it does |
|---|---|
| `app/page.tsx` | Landing page: hero, before/after example, how it works, pricing, FAQ |
| `app/app/page.tsx` | The generator, usage meter, variants, brand voice and history |
| `app/checkout/page.tsx` | **Mock** checkout that switches the browser to Pro |
| `app/api/generate/route.ts` | Calls Claude (`claude-opus-5-5`, low effort, structured JSON output, server-side refusal fallback) |
| `lib/plans.ts` | Plan limits and prices: edit them here |
| `lib/account.ts` | Demo account (plan, usage, history) kept in `localStorage` |

**Cost per listing:** about 1–3¢ in API usage, so a $19 Pro customer stays profitable unless they write hundreds of listings a month. A per-IP limit (30 per hour) in the API route protects your bill.

## Going live

The demo keeps the plan and usage in the browser, so anyone could bypass the limits. Before charging real customers:

1. **Accounts and database:** add Supabase Auth and a `profiles` table (`plan`, `usage_month`, `usage_count`, `brand_voice`). Then check the plan and limits inside `/api/generate`, not in the browser.
2. **Payments:** replace `app/checkout` with Stripe Checkout (or Lemon Squeezy, if Stripe isn't available in your country). Add a webhook that sets `plan = 'pro'` on `checkout.session.completed` and back to `free` on `customer.subscription.deleted`. Link "Cancel Pro" to the Stripe Customer Portal.
3. **Deploy:** push to GitHub, import the repository in Vercel and set `ANTHROPIC_API_KEY` plus your Stripe and Supabase keys.
4. **Legal:** add a Terms page and a Privacy page before taking payments.

## Getting customers (the part that actually makes money)

- Post before/after examples in Shopify, Etsy and Amazon seller communities (Reddit, Facebook groups, forums).
- Offer free listing rewrites to 10 sellers in exchange for feedback and testimonials.
- Write SEO pages such as "Etsy description generator" and "Amazon bullet point generator" that link to the free tier.
- List it in the Shopify App Store later. That's where the buyers already are.
