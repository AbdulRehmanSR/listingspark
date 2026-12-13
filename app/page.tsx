import Link from "next/link";
import { PLANS } from "@/lib/plans";

const STEPS = [
  { t: "Paste your notes", d: "Drop in the product name and whatever you know: materials, sizes, what makes it special." },
  { t: "Pick a marketplace & tone", d: "Shopify, Amazon, Etsy or eBay, each with its own conventions for titles and keywords." },
  { t: "Copy & publish", d: "Get a title, description, bullets, meta description and tags, ready to paste into your store." },
];

const FAQ = [
  { q: "Will it make things up about my product?", a: "No. ListingSpark is instructed to write only from the details you give it. It never invents specs, certifications or reviews, but always read the copy before publishing." },
  { q: "Which marketplaces does it support?", a: "Shopify, Amazon, Etsy and eBay. Each one gets titles, keywords and tone suited to how shoppers search there." },
  { q: "Can I cancel Pro any time?", a: "Yes. Pro is billed monthly and you can cancel whenever you like. You keep Pro until the end of the period you paid for." },
  { q: "Who owns the copy?", a: "You do. Use it in your store, ads and emails however you like." },
];

export default function Home() {
  return (
    <main>
      <section className="hero container">
        <h1>
          Product descriptions that <em>sell</em>, written in seconds
        </h1>
        <p className="lead">
          ListingSpark turns rough product notes into SEO-ready titles, descriptions, bullet points and tags for
          Shopify, Amazon, Etsy and eBay.
        </p>
        <div className="hero-cta">
          <Link href="/app" className="btn btn-primary">
            Write my first listing free →
          </Link>
          <Link href="/#pricing" className="btn btn-ghost">
            See pricing
          </Link>
        </div>
        <p className="hero-note">5 free listings every month · No credit card needed</p>
      </section>

      <section className="section container">
        <div className="compare">
          <div className="card">
            <div className="label">What you type</div>
            <p style={{ color: "var(--ink)" }}>
              <strong>Ceramic pour-over coffee set</strong>
              <br />
              handmade stoneware, dripper + 400ml carafe, matte sand glaze, dishwasher safe, fits standard #2 filters
            </p>
          </div>
          <div className="card after">
            <div className="label">What you get</div>
            <p style={{ color: "var(--ink)" }}>
              <strong>Handmade Stoneware Pour-Over Coffee Set: Dripper &amp; 400ml Carafe, Matte Sand Glaze</strong>
            </p>
            <p>
              Slow mornings deserve better than a plastic cone. This hand-thrown stoneware set pairs a dripper with a
              400ml carafe, finished in a soft matte sand glaze that looks as good on the shelf as it does on the
              counter…
            </p>
          </div>
        </div>
      </section>

      <section id="how" className="section container">
        <h2 className="section-title">How it works</h2>
        <p className="section-sub">From notes to a finished listing in under a minute.</p>
        <div className="grid-3">
          {STEPS.map((s, i) => (
            <div key={s.t} className="card">
              <div className="step-num">{i + 1}</div>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="pricing" className="section container">
        <h2 className="section-title">Simple pricing</h2>
        <p className="section-sub">Start free. Upgrade when ListingSpark is saving you hours.</p>
        <div className="pricing">
          {Object.values(PLANS).map((p) => (
            <div key={p.id} className={`card ${p.id === "pro" ? "plan-featured" : ""}`}>
              {p.id === "pro" && <span className="badge">Most popular</span>}
              <h3>{p.name}</h3>
              <div className="price">
                ${p.price}
                <small>/month</small>
              </div>
              <ul className="checklist">
                {p.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              {p.id === "pro" ? (
                <Link href="/checkout" className="btn btn-primary" style={{ width: "100%" }}>
                  Upgrade to Pro
                </Link>
              ) : (
                <Link href="/app" className="btn btn-ghost" style={{ width: "100%" }}>
                  Start free
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="section container faq" style={{ maxWidth: 760 }}>
        <h2 className="section-title">Questions</h2>
        <div style={{ marginTop: 28 }}>
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
