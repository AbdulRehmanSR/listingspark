# PitchShot

Paste a prospect's website and get a branded proposal that wins the client.

PitchShot audits any business website with **15 real checks** (speed, mobile, HTTPS, Google title and description, headline, broken links, tap-to-call and contact form, call to action, reviews, analytics, social previews, alt text, structured data, sitemap, outdated footer). It then turns the findings into a persuasive proposal PDF, a cold email and a follow-up email.

Built for freelancers and agencies that sell website and marketing services to small businesses.

**Status: working demo.** The audits are real. Checkout is **mocked** and the plans and usage are stored in the browser. See [Going live](#going-live).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

## Environment variables (set them in Vercel → Settings → Environment Variables)

| Name | Needed? | What it does |
|---|---|---|
| `ANTHROPIC_API_KEY` | Recommended | Claude writes the proposal and emails, tailored to each business. Without it, a template built from the same real findings is used. Get one at platform.claude.com → Settings → API keys, and **set a monthly spend limit** there. |
| `PAGESPEED_API_KEY` | Recommended | Adds Google's mobile and desktop speed scores and **screenshots of the prospect's site** to the proposal. It's free: in Google Cloud Console, enable "PageSpeed Insights API" and create an API key. Without it, the app uses its own simpler speed timing and no screenshots. |

## How it works

| Path | What it does |
|---|---|
| `lib/audit/` | The audit engine. `safeFetch.ts` downloads pages and refuses private or internal addresses. `checks.ts` holds the 15 checks. `pagespeed.ts` calls Google PageSpeed. `run.ts` builds the score. |
| `app/api/audit` | POST `{url}` → audit result |
| `app/api/proposal` | POST `{audit, agency}` → proposal (Claude `claude-opus-5-5`, structured output, can only use the audit's findings) |
| `components/ProposalView.tsx` | The proposal document (prints to PDF) |
| `app/app/page.tsx` | The app: agency details, URL box, progress, proposal, emails, history |
| `lib/plans.ts` | Free (3 a month, PitchShot footer) and Pro ($49/month): edit prices and limits here |

The "Made with PitchShot" footer on free proposals is free marketing: every proposal a free user sends shows your product to a business owner.

## Going live

1. **Accounts and database:** add Supabase Auth and a table for plan, usage and saved proposals, then check limits inside the API routes.
2. **Payments:** replace `app/checkout` with Stripe Checkout and a webhook that sets the user's plan.
3. **Abuse protection:** the per-IP limit in `lib/rateLimit.ts` lives in memory only. Rely on your Anthropic spend limit, and add a real limiter (for example Upstash) before you get traffic.
4. **Legal:** add Terms and Privacy pages.
